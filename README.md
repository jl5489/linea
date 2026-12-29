# LINEA 线外

The world is an uncoloured line drawing. Drive through it and finish the picture.

A 3D line-art racing game. Pick up paint and the world around your car turns from pencil sketch to full colour. As you drive, the picture folds flat into a top-down map, or into a side-scrolling shadow play. The whole game is one HTML file: raw WebGL2, no dependencies, nothing to install.

[![Trailer: a pencil-sketch old street fills with colour, then becomes a map, a shadow play and a neon city](docs/trailer.gif)](https://jl5489.github.io/linea/docs/linea-trailer.mp4)

**[▶ Play now](https://jl5489.github.io/linea/)**　·　[Watch the trailer with sound (25 s)](https://jl5489.github.io/linea/docs/linea-trailer.mp4)

The trailer is real footage from the game engine, with the colouring sped up and the HUD hidden. The game is in English and Chinese: it follows your browser's language, and a button on the main menu switches it.

![Johor Bahru old street, half sketch and half colour](docs/old-street.jpg)

| Neon city | Shadow play (2D side view) | Johor Strait |
|---|---|---|
| ![Neon city](docs/neon.jpg) | ![Shadow play](docs/shadow-play.jpg) | ![Johor Strait](docs/strait.jpg) |

## How to play

**Right away**: open https://jl5489.github.io/linea/ in any recent browser, on a computer or a phone. You can also download `linea.html` and play solo offline.

**With friends** (up to 8 players, anywhere):

1. The host clicks Play with friends, then Open a room
2. Copy the link and send it. Friends open it and click Join room
3. When everyone is in, the host clicks Start race

The host's page must stay open; closing it ends the room. If the host is on a phone and switches to a chat app to send the link, they should switch back to the game so friends can connect. The players' networks must allow direct connections. Some mobile data and office networks do not, so try another Wi-Fi if it fails.

**Same Wi-Fi, no internet**: install Python 3 on one computer, download this repository and double-click `和朋友一起玩.bat`. Friends open the address it shows in their browser.

| Key | Action |
|---|---|
| ← → | Steer (the throttle is automatic) |
| Space | Hop over cars, or bounce on them |
| Shift | Nitro |
| E | Skill |
| ↓ / X | Brake / drift |
| P / M | Pause / mute |

On a phone, steer with your left hand; hop, nitro and skill are on the right.

## What's inside

- **8 maps joined into one lap**: Johor Bahru old street, Johor Strait, the coast, the map, tea hills, shadow play, the Causeway, neon city. The scenery is drawn from local sights: five-foot-way shophouses and the red corner house of Jalan Tan Hiok Nee, kampung houses on stilts, kelong fishing platforms, rain trees, and the RTS Link viaduct
- **6 cars, and each one accelerates differently**: Honda City RS (smooth), Perodua Myvi (quick off the line), BMW M3 (hard gear shifts and exhaust pops), Toyota GR Supra (turbo lag, then a surge), Tesla Roadster (instant cold-gas thrust, and a barrel roll when it hops) and Mercedes G-Class (slow to start, hard to stop)
- **Your own paint**: choose the body, roof, rims and brake calipers separately from 20 colours, glossy or matte, or pick one of 10 ready-made schemes. Friends see your colours online
- **6 skill packs**: ink splash, magnet, armour, rocket, slow time and full colour, unlocked by achievements
- **28 achievements** and an album that records your laps, your best lap time and the maps you have fully coloured
- **All music is synthesised live**: the old street plays the 24 Festive Drums, an art form born in Johor Bahru, and more drummers join as the colour fills in. The shadow play uses the folk song *Mo Li Hua* (Jasmine Flower)

- **It keeps getting harder**: with every map the traffic gets faster and closer together, more cars change lanes (they signal first), corners tighten and potholes appear. There is no last level, and there is always a way through
- **Forks**: the road sometimes splits. The shortcut is a little shorter and has more paint but more traffic; the main road is calmer
- **Racing friends**: if your car is wrecked you can watch the others and switch between them. The podium shows who came first, second and third

## Grades

Every run ends with a grade. It adds up four things, and the result page shows each one.

| Item | Points |
|---|---|
| Finish the lap | +2.0 |
| Average colour | average colour × 2.2 (+2.2 if everything is in full colour) |
| Near-miss overtakes | about +0.02 each, counted up to 45, at most +1.0 |
| Crashes | −0.12 each |

| Grade | Total |
|---|---|
| Masterwork | above 3.4 |
| Outstanding | above 2.7 |
| Fine work | above 1.6 |
| Study | above 0.8 |
| Rough draft | 0.8 or less |

Example: a finished lap, 62% average colour, 14 near misses and 2 crashes gives 2.0 + 1.36 + 0.31 − 0.24 = 3.44, a Masterwork.

![Result page](docs/result.jpg)

## If it runs slowly

Press P. The pause menu shows the frame rate, the picture quality and the graphics card in use. Set the quality to Fastest. On a laptop that is using its integrated graphics, open Windows Settings → System → Display → Graphics and set your browser to High performance.

## Online play and privacy

- No accounts, and no server of our own. Scores and achievements stay in your browser.
- Two public MQTT services (EMQX and HiveMQ) and the Google and Cloudflare STUN servers help players find each other. The pairing messages are encrypted with the room code.
- After that, game data goes directly between players and is encrypted. This means people in the same room can technically see each other's IP address, so only send room links to people you know.

## Working on the code

The source is in `src/`. The files are joined in number order into `linea.html`:

```
python build.py
```

Test the room rules (needs Node.js 18 or newer):

```
node --test
```

| File | What it does |
|---|---|
| `12_lang.js` | English text for the interface (the code itself is written in Chinese) |
| `20_theme.js` | Colours and light for each map |
| `30_mesh.js` | Models: traffic, houses and so on |
| `31_scenery.js` | Trees, shophouses, kampung houses, road signs |
| `35_cars.js` | Tools for building detailed car bodies |
| `36_garage.js` | The six playable cars and how each one accelerates |
| `40_render.js` | WebGL2 renderer: outlines, paper grain, colouring |
| `50_world.js` | Track and scenery |
| `60_audio.js` | Music and sound effects |
| `65_prog.js` | Skill packs and achievements |
| `70_game.js` | Driving, traffic, collisions, difficulty |
| `74_online.js` | Online play: rooms, pairing, direct connections |
| `75_net.js` | Race sync (the same-Wi-Fi server is `linea_server.py`) |
| `80_ui.js` | Interface and grades |

Car names only describe what the models are based on. This project is not connected with any car maker.
