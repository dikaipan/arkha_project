<p align="center">
  <img src="https://img.shields.io/badge/version-2.1.0-blue.svg" alt="Version">
  <img src="https://img.shields.io/badge/license-Apache%202.0-green.svg" alt="License">
  <img src="https://img.shields.io/badge/platform-Web%20%7C%20Desktop-orange.svg" alt="Platform">
  <img src="https://img.shields.io/badge/offline-first-100%25-brightgreen.svg" alt="Offline First">
</p>

<h1 align="center">ARKHA Dashboard</h1>

<p align="center">
  <strong>Autonomous Resilient Knowledge Hub & Arsenal</strong>
</p>

<p align="center">
  A digital survival infrastructure for offline communication, knowledge management, and resource tracking. Built for scenarios where internet connectivity is limited, unreliable, or completely unavailable.
</p>

<p align="center">
  <a href="#-features">Features</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-documentation">Documentation</a> •
  <a href="#-contributing">Contributing</a> •
  <a href="#-license">License</a>
</p>

---

<div align="center">
  <img src="docs/screenshots/dashboard.png" alt="ARKHA Dashboard" width="100%">
</div>

---

## ✨ Why ARKHA?

When disaster strikes, communication networks fail. When you're in remote locations, internet is unavailable. When infrastructure collapses, you need systems that work independently.

**ARKHA is designed for:**
- 🏚️ **Remote field operations** - Scientific expeditions, humanitarian missions,野外 survival
- 🚨 **Disaster response** - Earthquakes, floods, hurricanes where infrastructure is damaged
- 📡 **Mesh networking** - LoRa-based community communication without cellular infrastructure
- ⚡ **Complete offline operation** - 100% functionality without internet connectivity

### Key Differentiators

| Feature | ARKHA | Other Solutions |
|---------|-------|-----------------|
| Offline Authentication | ✅ Local PIN-based | ❌ Requires cloud |
| Database | ✅ IndexedDB (100% local) | ❌ Requires server |
| Map Tiles | ✅ Downloadable offline tiles | ❌ Requires internet |
| AI Assistant | ✅ Fallback to offline knowledge base | ❌ No fallback |
| Sync | ✅ Export/Import JSON | ❌ Proprietary cloud sync |
| Resource Tracking | ✅ Burn rate, alerts | ❌ Basic inventory |

---

## 📦 Features

### Core Modules

| Module | Description | Offline |
|--------|-------------|---------|
| 🗺️ **Atlas** | Offline-capable map with markers, routing, GPS tracking | ✅ |
| 📦 **Logistics** | Resource tracking with burn rate analysis & alerts | ✅ |
| 📖 **LogBook** | Daily journal with severity levels & categories | ✅ |
| 🔐 **Auth** | Local PIN-based authentication, no cloud required | ✅ |
| 💾 **Backup** | Export/import all data as JSON | ✅ |
| 🤖 **AI Command** | AI assistant with offline knowledge base fallback | ⚡ |
| 📚 **Vault** | Knowledge repository with file uploads | ✅ |
| ⚕️ **Medis** | Medical triage AI with quick reference cards | ⚡ |
| 📻 **Pulse** | LoRa mesh communication interface | ⚡ |
| 📡 **Spectra** | RF spectrum analyzer (microphone input) | ✅ |
| ⚡ **Grid** | Energy & IoT monitoring dashboard | ⚡ |
| 🔒 **Sentinel** | Security camera interface | ⚡ |
| 🌐 **Nexus** | Mesh network topology visualization | ⚡ |
| 🌤️ **Atmos** | Environmental monitoring (Open-Meteo API) | ⚡ |
| 🎓 **Akademi** | Offline education platform | ✅ |
| 📋 **SOP** | Standard operating procedure checklists | ✅ |
| 🔢 **Calc** | Survival resource calculators | ✅ |
| 📡 **Morse** | Morse code encoder & radio reference | ✅ |

Legend: ✅ Fully offline | ⚡ Requires initial data/optional API

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ 
- **npm** or **pnpm**

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/arkha-dashboard.git
cd arkha-dashboard

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Start development server
npm run dev
```

The application will be available at `http://localhost:3000`

### First Run Setup

On first launch, ARKHA will prompt you to create a user profile:

1. **Enter your name** - Display name for the system
2. **Create a PIN** - Minimum 4 digits for local authentication
3. **Start using ARKHA** - All data stored locally in your browser

> ⚠️ **Note**: PIN is stored as SHA-256 hash. There's no password recovery - remember your PIN!

---

## 📱 Screenshots

<div align="center">
  <table>
    <tr>
      <td><img src="docs/screenshots/login.png" alt="Login" width="400"></td>
      <td><img src="docs/screenshots/dashboard.png" alt="Dashboard" width="400"></td>
    </tr>
    <tr>
      <td><img src="docs/screenshots/logistics.png" alt="Logistics" width="400"></td>
      <td><img src="docs/screenshots/atlas.png" alt="Atlas Map" width="400"></td>
    </tr>
    <tr>
      <td><img src="docs/screenshots/vault.png" alt="Vault" width="400"></td>
      <td><img src="docs/screenshots/logbook.png" alt="LogBook" width="400"></td>
    </tr>
  </table>
</div>

---

## 📖 Documentation

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        ARKHA Dashboard                       │
├─────────────────────────────────────────────────────────────┤
│  Frontend (React + TypeScript + TailwindCSS + Motion)       │
├─────────────────────────────────────────────────────────────┤
│                     Dexie.js (IndexedDB)                    │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐           │
│  │  users  │ │resources│ │ markers │ │   logs  │ ...       │
│  └─────────┘ └─────────┘ └─────────┘ └─────────┘           │
├─────────────────────────────────────────────────────────────┤
│  Optional Backend (Express.js)                               │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐            │
│  │  AI Proxy   │ │ Mesh API    │ │ Tile Server │            │
│  │ (Ollama)    │ │ (LoRa)      │ │ (Offline)   │            │
│  └─────────────┘ └─────────────┘ └─────────────┘            │
└─────────────────────────────────────────────────────────────┘
```

### Data Storage

All data is stored locally in IndexedDB:

| Store | Purpose |
|-------|---------|
| `users` | User profiles & authentication |
| `resources` | Inventory items |
| `markers` | Map markers |
| `logs` | Journal entries |
| `contributions` | Knowledge uploads |
| `supplyLogs` | Stock movement history |
| `settings` | App preferences |

### Offline Map Tiles

For fully offline maps, download tiles for your region:

```bash
# Download Jakarta area tiles (200-400 MB)
python download_tiles.py

# Or specify zoom levels
python download_tiles.py --zoom 5-15 --area jakarta
```

---

## ⚙️ Configuration

### Environment Variables

Create a `.env` file:

```env
# Optional: Anthropic API key for AI features
ANTHROPIC_API_KEY=your_api_key_here

# Optional: Ollama endpoint for local AI
OLLAMA_BASE=http://localhost:11434

# Server port
PORT=3000
```

### Optional Services

| Service | Purpose | Required |
|---------|---------|----------|
| **Anthropic API** | AI medical triage & command | Optional |
| **Ollama** | Local AI (no internet needed) | Optional |
| **Open-Meteo** | Weather data | Automatic |

---

## 🔧 Development

### Project Structure

```
arkha-v2/
├── src/
│   ├── components/          # React components (17 modules)
│   │   ├── DashboardHome.tsx
│   │   ├── AtlasModule.tsx
│   │   ├── LogisticsModule.tsx
│   │   └── ...
│   ├── context/             # React contexts
│   │   ├── AuthContext.tsx  # Offline auth
│   │   └── LanguageContext.tsx
│   ├── lib/
│   │   ├── db.ts           # Dexie database
│   │   ├── backup.ts       # Export/import
│   │   └── utils.ts
│   ├── types.ts
│   └── App.tsx
├── public/
│   ├── sw.js               # Service worker
│   └── manifest.json
├── server.ts                # Express backend
├── download_tiles.py        # Tile downloader
└── package.json
```

### Commands

```bash
npm run dev      # Start development server
npm run build    # Production build
npm run lint     # TypeScript check
npm run preview   # Preview production build
```

### Tech Stack

| Technology | Purpose |
|------------|---------|
| **React 19** | UI framework |
| **TypeScript** | Type safety |
| **TailwindCSS 4** | Styling |
| **Motion** | Animations |
| **Dexie.js** | IndexedDB wrapper |
| **Leaflet.js** | Maps |
| **Express.js** | Backend server |
| **Vite** | Build tool |

---

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

### Development Workflow

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Style

- Use TypeScript strict mode
- Follow existing component patterns
- Add comments for complex logic
- Write descriptive commit messages

---

## 🐛 Known Issues

| Issue | Status | Workaround |
|-------|--------|------------|
| Map tiles require download | 📋 Planned | Use online mode or run `download_tiles.py` |
| AI features need API key | ✅ Expected | Use offline knowledge base fallback |
| Data lost on browser clear | ✅ Expected | Use Export Backup feature |

---

## 🗺️ Roadmap

- [ ] **PWA Support** - Install as native app
- [ ] **WebRTC Video** - Peer-to-peer video calls in mesh network
- [ ] **Plugin System** - Extensible module architecture
- [ ] **Multi-language** - Full i18n support
- [ ] **Mobile Apps** - React Native versions
- [ ] **Hardware Integration** - LoRa USB devices, sensors

---

## 📄 License

This project is licensed under the **Apache License 2.0** - see the [LICENSE](LICENSE) file for details.

```
Copyright 2024 ARKHA Contributors

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
```

---

## 🙏 Acknowledgments

- **OpenStreetMap** - Map data and tiles
- **HOTOSM** - Humanitarian OpenStreetMap Team
- **Leaflet.js** - Interactive maps library
- **Anthropic** - Claude AI API
- **Open-Meteo** - Free weather API
- **Dexie.js** - IndexedDB wrapper
- **Lucide** - Icon set

---

## 📞 Support

- **Documentation**: [docs/](docs/)
- **Issues**: [GitHub Issues](https://github.com/your-username/arkha-dashboard/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-username/arkha-dashboard/discussions)

---

<div align="center">
  <sub>Built with ❤️ in Jekardah</sub>
</div>