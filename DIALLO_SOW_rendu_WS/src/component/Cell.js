import React, { useState, useEffect } from 'react';
import { moveDirection } from '../API/stardog';

export default function Cell({ x, y, types, update }) {
  const [type, setType] = useState('');

  useEffect(() => {
    if (types) {
      const newType = types[`cell${x}${y}`] || '';
      if (newType !== type) {
        setType(newType);
      }
    }
  }, [type, types, x, y]); 

  const click = () => {
    if (!type) return;

    const directions = ["north", "south", "east", "west"];
    const dir = type.split(" ").find(t => directions.includes(t));

    if (dir) {
      moveDirection(dir)
        .then(update)
        .catch(console.error);
    } else {
      console.warn("No valid direction found for:", type);
    }
  };

  return (
    <div onClick={click} className={`cell ${type}`} />
  );
}
