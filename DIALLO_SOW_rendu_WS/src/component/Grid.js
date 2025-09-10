import React, { useState, useEffect, useCallback } from 'react';
import { getState, restartGame, moveDirection } from '../API/stardog';
import Cell from './Cell';

const SIZE = 10; 

export default function Grid() {
  const [gridData, setGridData] = useState({});

  const update = useCallback(() => {
    getState()
      .then(setGridData)
      .catch(err => console.error("Error fetching game state:", err));
  }, []);

  const resetGame = async () => {
    try {
      await restartGame();
      update();
    } catch (err) {
      console.error("Error restarting game:", err);
    }
  };

  const handleMovement = useCallback((event) => {
    const directions = {
      ArrowUp: "north",
      ArrowDown: "south",
      ArrowLeft: "west",
      ArrowRight: "east"
    };

    const dir = directions[event.key];

    if (dir) {
      moveDirection(dir)
        .then(update)
        .catch(err => console.error("Movement error:", err));
    }
  }, [update]);

  useEffect(() => {
    document.addEventListener("keydown", handleMovement);
    return () => document.removeEventListener("keydown", handleMovement);
  }, [handleMovement]);

  useEffect(() => {
    update();
  }, [update]);

  const renderCells = () => {
    const elements = [];
    for (let row = 0; row < SIZE; row++) {
      for (let col = 0; col < SIZE; col++) {
        elements.push(
          <Cell key={`${row}-${col}`} types={gridData} x={row} y={col} update={update} />
        );
      }
    }
    return elements;
  };

  return (
    <div className='game-wrapper'>
      <div className='controls'>
        <button className='reset-btn' onClick={resetGame}>
          Restart Game
        </button>
      </div>
      <div className='grid-container'>
        {renderCells()}
      </div>
    </div>
  );
}
