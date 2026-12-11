<h1 align="center">SquadLayer</h1>

<div align="center">
    <a href="https://discord.gg/BNPAc5kEJP">
      <img src="https://img.shields.io/badge/Discord-111?style=for-the-badge&logo=discord&logoColor=white" alt="discord"></a>
    <a href="./CHANGELOG.md">
      <img src="https://img.shields.io/badge/CHANGELOG-111?style=for-the-badge&logo=github&logoColor=white" alt="changelog"></a>
</div>

</br>

A layer builder for [Squad](https://joinsquad.com/), developed as part of the [SquadCalc](https://squadcalc.app/) project.

It was designed to support Offworld's Community Layers process: community members and developers can quickly prototype RAAS and Invasion layer ideas using templates for lanes, flag clusters, main bases and custom map borders.

> [!NOTE]
> SquadLayer does **not** generate a playable in-game layer. It is a tool for designing and visualizing layer concepts on the map. The result is reference material for developers or modders, who recreate it by hand in the Unreal Engine editor.

</br>

# **Features**

<details>
  <summary><b>Lanes, clusters and flags</b></summary>
  </br>

  Build a layer the way the game generates one: add lanes with **ADD LANE**, add clusters to each lane with **ADD CLUSTER**, then place flags in each cluster.

  * Drag main bases, clusters and flags to move them
  * Right-click to delete flags or entire clusters
  * Drop a cluster onto a cluster of another lane to copy it, or make them share flags

  <div align="center">
    <img width="70%" src="./public/img/snapping.gif" alt="sharing flags between clusters">
  </div>
</details>

<details>
  <summary><b>Try it</b></summary>
  </br>

  Simulate how the game would roll your layer: the **TRY IT** button picks a random lane, then a random flag in each of its clusters, so you can check every possible outcome.

  <div align="center">
    <img width="70%" src="./public/img/tryit.gif" alt="try it preview">
  </div>
</details>

<details>
  <summary><b>Flags and main bases</b></summary>
  </br>

  * Set each flag's capture zone name and shape (circle, rectangle, capsule), and optionally link it to another cluster
  * Set the protection and no-deployment radii of main bases
  * Right-click the map to add main base icons: helipads, ammo crates, spawn points, repair stations
</details>

<details>
  <summary><b>Saving and sharing</b></summary>
  </br>

  * Download the layer as a `.json` file and load it back later
  * Copy a shareable link (complex layers may need a URL shortener)
</details>

<details>
  <summary><b>Built-in tutorial</b></summary>
  </br>

  The settings hold a tutorial on how random layers work and on the common layer design mistakes: wrong cluster counts, uneven lanes, information disadvantages, layers that are too predictable.
</details>

<details>
  <summary><b>Languages</b></summary>
  </br>

  English, French, Russian and Chinese.
</details>

</br>

# **Running locally**

Requires [Node.js](https://nodejs.org/).

```bash
npm install
```

```bash
cp .env.template .env
```

```bash
npm run start
```

| Script | Does |
|---|---|
| `npm run start` | Dev server (port 3000 by default, see `.env`) |
| `npm run build` | Production build in `dist/` |
| `npm run lint` | stylelint, htmlhint and eslint |

</br>

# **Attributions**

🗺️ Map system built on **[Leaflet JS](https://leafletjs.com/)**  
🖼️ Map images and marker icons are from the Squad SDK by **[Offworld Industries](https://www.offworldindustries.com/)**  
🧮 Layer and faction data are extracted thanks to the **[Squad-Wiki Pipeline Map Data](https://github.com/Squad-Wiki/squad-wiki-pipeline-map-data)** SDK extractor tools *(special thanks to [Shanomac99](https://github.com/Shanomac99))*  
🔣 Icons by **[FontAwesome](https://fontawesome.com/icons)**

</br>

# **License**

[MIT License (Non-Commercial)](./LICENSE)

</br>

# **Support the project**

[![buy me a coffee](https://img.shields.io/badge/BUY%20ME%20A%20COFFEE-b12222?style=for-the-badge&logo=buy-me-a-coffee&logoColor=white)](https://buymeacoffee.com/sharkman)
