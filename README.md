# Lanternguard

![The Lanternguard logo: three small heroes and a tall hooded figure following a lantern](shots/logo.jpg)

Prepare in the light. Survive the dark. Keep the lantern burning for seven nights.

**Play it: [tycj.dev/lanternguard](https://tycj.dev/lanternguard/)**. Free, no sign-up, nothing to install. Works on phones too.

**Watch the [trailer](https://youtu.be/RhRu_IyLYlU)** (1:20).

## How it plays

| By day | By night |
|---|---|
| ![The camp in daylight with walls, spikes and lamps](shots/day.jpg) | ![Joma holding the line while monsters close in](shots/night.jpg) |
| Place your heroes, build walls and lamps, buy gear and pick skills. | You click, it gets dark, and the fight plays itself. You find out if your plan was any good. |

Monsters drop gold, gold buys a better plan, and each dawn you choose a blessing that lasts the whole run. Joma is always hungry, Jasper is always annoyed, and Jon is always cheerful.

## How it's built

Plain JavaScript with no libraries and no build step. The page loads seven files, one logo and a font.

| File | What it does |
|---|---|
| `sim.js` | The rules. It draws nothing, so the same battle runs in the page or thousands of times in Node |
| `view.js` | The 3D field in WebGL2: block world, shadows, lamps, particles and glow |
| `sprite.js` | Builds each character from simple solid shapes and paints it as pixel art, frame by frame |
| `icons.js` | Draws every item, skill and blessing on a small pixel grid |
| `audio.js` | Plays all music and sound live with Web Audio. There are no sound files |
| `game.js` | The screens, the story, and turning battle events into things you see and hear |
| `balance.js` | Plays many full runs with different kinds of player, to check the difficulty |
| `brand/` | The code that draws the logo |

A few choices worth a look:

- **Rules and drawing are separate.** That makes the balance checks possible: a careless player should lose early, and a careful one should usually make it to the end.
- **Battles are repeatable.** The random numbers start from a seed, so the same setup always gives the same night.
- **It costs almost nothing to host.** It's a folder of plain files. Progress is saved in your browser only.

## Run it yourself

```
python -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000.

To check the balance after changing a rule (needs Node):

```
node balance.js 40
```

It prints how many runs each kind of player survives, night by night.

## How it was made

I came up with the idea and the design, played it, and kept asking for changes until it was fun. AI tools helped turn that into code, art and music. The story is on the blog: [I Was a Gamer Kid. Now I Can Make the Games.](https://tycj.dev/blog/i-was-a-gamer-kid-now-i-make-games/)

## Licence

The code is [MIT](LICENSE). The name, logo, characters, pictures, music and story are not: see [ASSETS.md](ASSETS.md).

More projects and plain-language explainers: [tycj.dev](https://tycj.dev) and [YouTube](https://www.youtube.com/@tycjdev).
