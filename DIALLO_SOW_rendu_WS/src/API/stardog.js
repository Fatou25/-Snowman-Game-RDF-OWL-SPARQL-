import pkgStardog from 'stardog';
import { extractData, uriToId } from './utils.js';
import { username, password, endpoint } from './stardogConfig.js';

const { Connection, query } = pkgStardog;

const conn = new Connection({
  username: username,
  password: password,
  endpoint: endpoint
});
const database = 'snowman';

// Récupérer la cellule où se trouve le joueur
export function getPlayer() {
  const queryString = 'SELECT ?player WHERE { ?player a :CellPlayer }';

  return query.execute(conn, database, queryString, 'application/sparql-results+json', {
    limit: 1,
    reasoning: true
  })
  .then(res => res.ok ? res.body.results.bindings : Promise.reject(res.statusText))
  .then(data => data.length > 0 ? uriToId(data[0].player.value) : null)
  .catch(err => console.error("Erreur lors de la récupération du joueur :", err));
}

// Récupérer les informations de l'état du jeu
export function getState() {
  const queryString = `
  SELECT ?player ?north ?south ?east ?west ?littleSnowman ?mediumSnowman ?bigSnowman ?littleAndMediumSnowman ?mediumAndBigSnowman ?littleAndBigSnowman ?finalSnowman
  WHERE {
    ?player a :CellPlayer.
    OPTIONAL { ?player :hasNorth ?north . }
    OPTIONAL { ?player :hasSouth ?south . }
    OPTIONAL { ?player :hasEast ?east . }
    OPTIONAL { ?player :hasWest ?west . }
    OPTIONAL { ?littleSnowman :hasBall :littleSnowman . }
    OPTIONAL { ?mediumSnowman :hasBall :mediumSnowman . }
    OPTIONAL { ?bigSnowman :hasBall :bigSnowman . }
    OPTIONAL { ?littleAndBigSnowman :hasBall :littleAndBigSnowman . }
    OPTIONAL { ?littleAndMediumSnowman :hasBall :littleAndMediumSnowman . }
    OPTIONAL { ?mediumAndBigSnowman :hasBall :mediumAndBigSnowman . }
    OPTIONAL { ?finalSnowman :hasBall :finalSnowman . }
  }
  `;

  return query
    .execute(conn, database, queryString, 'application/sparql-results+json', { reasoning: true })
    .then(response => response.ok ? response.body.results.bindings : Promise.reject(response.statusText))
    .then(data => {
      if (!data.length) return {}; // Retourne un objet vide si aucune donnée

      const gameState = data.reduce((state, entry) => {
        Object.entries(entry).forEach(([key, value]) => {
          const id = uriToId(value.value);
          state[id] = state[id] ? `${state[id]} ${key}` : key;
        });
        return state;
      }, {});

      return gameState;
    })
    .catch(error => console.error("Erreur lors de la récupération de l'état du jeu :", error));
}

// Réinitialiser le jeu
export function restartGame() {
  const queryString = `
  DELETE WHERE { 
    ?player a :CellPlayer .
    ?cell :hasBall ?snowObject .
  };

  INSERT DATA {
    :cell32 a :CellPlayer .
    :cell42 :hasBall :littleSnowman .
    :cell99 :hasBall :mediumSnowman .
    :cell62 :hasBall :bigSnowman .
  }
  `;

  return query.execute(conn, database, queryString, 'application/sparql-results+json', {
    reasoning: true
  })
  .then(res => res.ok ? console.log("Le jeu a été réinitialisé") : Promise.reject(res.statusText))
  .catch(err => console.error("Erreur lors de la réinitialisation :", err));
}

// Vérifier la possibilité d'un mouvement
function validateMove(direction) {
  // Définition des directions du jeu
  const directions = {
    north: "hasNorth",
    south: "hasSouth",
    east: "hasEast",
    west: "hasWest"
  };
  if (!(direction in directions)) {
    return Promise.reject(new Error(`Direction invalide : ${direction}`));
  }

  const queryString = `
    SELECT ?newPosition ?snowItem ?nextPosition ?nextSnowItem
    WHERE {
      ?player a :CellPlayer .
      ?player :${directions[direction]} ?newPosition .
      OPTIONAL { ?newPosition :hasBall ?snowItem . }
      OPTIONAL { 
        ?newPosition :${directions[direction]} ?nextPosition .
        OPTIONAL { ?nextPosition :hasBall ?nextSnowItem . }
      }
    }
  `;

  return query.execute(conn, database, queryString, 'application/sparql-results+json', {
    reasoning: true
  })
  .then(res => res.ok ? res.body.results.bindings : Promise.reject(res.statusText))
  .then(data => data.length === 0 ? null : extractData(data))
  .catch(err => console.error("Erreur lors de la validation du mouvement :", err));
}

// Gérer le déplacement du joueur
export function moveDirection(direction) {
  return validateMove(direction)
  .then(movementData => {
    if (!movementData) {
      console.warn(`Déplacement impossible vers : ${direction}`);
      return;
    }

    const { newPosition, snowItem, nextPosition, nextSnowItem } = movementData;

    if (!newPosition || newPosition === "wall") {
      console.warn("Déplacement bloqué par un obstacle.");
      return;
    }

    let queryString = `
      DELETE { ?player a :CellPlayer }
      INSERT { :${newPosition} a :CellPlayer }
      WHERE { ?player a :CellPlayer }
    `;

    if (snowItem) {
      if (!nextPosition || nextPosition === "wall") {
        console.warn("Impossible de pousser la boule, obstacle détecté.");
        return;
      }

      if (nextSnowItem) {
        mergeSnowballs(newPosition, nextPosition, snowItem, nextSnowItem)
          .then(() => console.log(`Fusion des boules de neige à ${nextPosition}`));
      } else {
        queryString = `
          DELETE { 
            ?player a :CellPlayer .
            :${newPosition} :hasBall :${snowItem} 
          }
          INSERT { 
            :${newPosition} a :CellPlayer .
            :${nextPosition} :hasBall :${snowItem} 
          }
          WHERE { 
            ?player a :CellPlayer .
            :${newPosition} :hasBall :${snowItem} 
          }
        `;
      }
    } 

    return query.execute(conn, database, queryString, 'application/sparql-results+json', {
      reasoning: true
    });
  })
  .catch(err => console.error("Erreur lors du déplacement :", err));
}

// Fusionner deux boules de neige
function mergeSnowballs(cellA, cellB, ballA, ballB) {
  const fusionMapping = {
    "littleSnowman:mediumSnowman": "littleAndMediumSnowman",
    "mediumSnowman:bigSnowman": "mediumAndBigSnowman",
    "littleSnowman:bigSnowman": "littleAndBigSnowman",
    "littleAndMediumSnowman:bigSnowman": "finalSnowman",
    "mediumAndBigSnowman:littleSnowman": "finalSnowman",
    "littleAndBigSnowman:mediumSnowman": "finalSnowman"
  };

  const fusionKey = `${ballA}:${ballB}`;
  const reverseKey = `${ballB}:${ballA}`;
  let newSnowball = fusionMapping[fusionKey] || fusionMapping[reverseKey];

  if (!newSnowball) {
    console.warn("Fusion impossible entre ces boules de neige.");
    return Promise.resolve(false);
  }

  const queryString = `
    DELETE { :${cellA} :hasBall :${ballA} . :${cellB} :hasBall :${ballB} }
    INSERT { :${cellB} :hasBall :${newSnowball} }
    WHERE { :${cellA} :hasBall :${ballA} . :${cellB} :hasBall :${ballB} }
  `;

  return query.execute(conn, database, queryString, 'application/sparql-results+json', { reasoning: true });
}
