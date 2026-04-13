# Musicloud Rapper Simulator

A management/life-sim game built for Yandex Games using Phaser 3 + Vite + TypeScript.

## Architecture
- **Scenes**: Under `src/scenes`, manages the full-screen flow.
- **Panels**: Under `src/panels`, overlay scenes providing interactive menus (School, Studio, Concerts, etc.).
- **GameStateManager**: Under `src/core/GameStateManager.ts`, handles stats, money, fans.
- **SaveLoadService**: Under `src/core/SaveLoadService.ts`, handles localStorage (easily replaceable by Yandex SDK).
- **Data & Logic**: Pure TS modules handling math and configurations.

## Setup & Dev
1. Run `npm install`
2. Run `npm run dev` to start a local development server with HMR.

## Build for Production
1. Run `npm run build`
2. Outputs into `dist/`. Suitable for uploading directly to Yandex Games.
ыыыы