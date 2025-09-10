# Rapport de Snowman

## Composition du Binôme

- **Binôme 1 : DIALLO Fatoumata (22013282)**
- **Binôme 2 : SOW Ismael (22014919)**

## **Concepts ajoutés**

- CellNorthPlayer, CellSouthPlayer, CellEastPlayer, CellWestPlayer

- CellBall

- CellFree

- MovableToNorth, MovableToSouth, MovableToEast, MovableToWest

- littleAndBigSnowman

## Propriétés ajoutées

- hasBall : Relation indiquant qu'une cellule possède une boule.

- hasNorth, hasSouth, hasEast, hasWest

L'objectif de ces équivalences est d'optimiser les requêtes en permettant de consulter directement des concepts abstraits, plutôt que de vérifier chaque condition individuellement.

Cependant, l'inférence pour **MovableToNorth, MovableToSouth, MovableToEast, MovableToWest** et **CellFree** ne fonctionne pas comme prévu. Nous avons donc dû ajuster nos requêtes pour pallier ce problème.

## Requêtes SPARQL Utilisées

```sparql
SELECT ?player ?north ?south ?east ?west ?littleSnowman ?mediumSnowman ?bigSnowman 
  ?littleAndMediumSnowman ?mediumAndBigSnowman ?littleAndBigSnowman ?finalSnowman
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
```

**Objectif  :** Récupérer l'état du jeu.

---

```sparql
  DELETE { ?player a :CellPlayer }
  INSERT { :${newPosition} a :CellPlayer }
  WHERE { ?player a :CellPlayer }
```

**Objectif** : déplacer le joueur

---

```sparql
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
```

**Objectif** : Réinitialiser le jeu

```sparql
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
```

**Objectif** : Vérifie si le joueur peut se déplacer dans une direction donnée, s’il y a un snowman et si celui-ci peut être poussé.

---

```sparql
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
```

**Objectif** : Déplace le joueur et pousse une boule si possible.

---

```sparql
 DELETE { :${cellA} :hasBall :${ballA} . :${cellB} :hasBall :${ballB} }
  INSERT { :${cellB} :hasBall :${newSnowball} }
  WHERE { :${cellA} :hasBall :${ballA} . :${cellB} :hasBall :${ballB} }
```

**Objectif** : Fusionne deux boules.
