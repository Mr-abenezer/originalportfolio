import React from 'react';
import { createRoot } from 'react-dom/client';
import Antigravity from './Antigravity.jsx';

const mount = document.getElementById('antigravity-root');

if (mount) {
  createRoot(mount).render(
    <div className="antigravity-layer" aria-hidden="true">
      <Antigravity
        colors={['#5227FF', '#FF9FFC', '#B497CF']}
        count={1500}
        magnetRadius={9}
        ringRadius={7}
        particleSize={0.9}
        autoAnimate={true}
      />
    </div>
  );
}
