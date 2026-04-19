# 🛟 L'Arche

A 1 to 4 player local co-op browser game. Built with Three.js, no build step.

**Un jour en mer. Quatre gardiens. Quatre animaux farceurs.** Ensemble,
gardez l'arche à flot jusqu'à la Terre Promise, soignez les animaux et
colmatez les fuites pendant que la tempête gronde.

## 🎯 Rôles (un par joueur, jusqu'à 4)

| Rôle | Mission |
|---|---|
| 🧭 **Capitaine** | Tient la barre pour garder le cap |
| 🩺 **Vétérinaire** | Soigne les animaux stressés / blessés |
| 🍲 **Cuisinier** | Nourrit les animaux affamés |
| 🔧 **Matelot** | Colmate les fuites avant que l'arche ne coule |

Les rôles non choisis sont contrôlés par une IA.

## 🕹️ Commandes (clavier partagé)

| Joueur | Déplacement | Action |
|---|---|---|
| 1 | `Z Q S D` / `W A S D` | `Espace` |
| 2 | `↑ ← ↓ →` | `Entrée` |
| 3 | `I J K L` | `O` |
| 4 | `Pavé numérique 8 4 5 6` | `Pavé num. 0` |

## ▶️ Lancer le jeu

Il faut un serveur HTTP local (les modules ES ne se chargent pas via `file://`).

```bash
python3 -m http.server 8000
# puis ouvre http://localhost:8000
```

Ou avec Node :

```bash
npx serve .
```

## 📦 Structure

```
index.html          Page + importmap (Three.js vendored)
styles.css          HUD + menus
vendor/three.*      Three.js r161 (vendored, pas besoin d'internet)
src/
  main.js           Bootstrap, caméra, render loop
  game.js           Logique : interactions, IA, événements, win/loss
  world.js          Scène, ciel, océan animé, arche
  player.js         Personnages cartoon + items portés
  animal.js         Animaux (éléphant, lion, singe, pingouin) + humeurs
  station.js        Barre, cuisine, vétérinaire, atelier, fuites
  input.js          Gestion multi-clavier (AZERTY + QWERTY)
  hud.js            Mises à jour DOM
  config.js         Constantes du gameplay
```
