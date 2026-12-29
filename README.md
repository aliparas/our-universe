# Our universe

Two suns, one for each of you. Every planet is a memory. Opening them pulls the suns closer, and each planet adds its notes to the song. When all are open, the suns orbit each other and a letter appears.

## Run it

```bash
npm install
npm run dev
```

## Make it yours

Edit `src/story.js`. It holds the names, colours, orbiting sentences, memories and letter.

- **Photos:** put them in `public/photos` and set `photo: '/photos/beach.jpg'`. Resize them to about 1200px wide so the page loads fast. Planets show the centre of the photo.
- **Voice notes:** put them in `public/voice` and set `voice: '/voice/beach.mp3'`. A play button appears on that memory. Use mp3 or m4a.
- **More or fewer memories:** add or remove entries. 5 to 9 looks best.
- **The song:** the notes are in `src/music.js`, in `MELODY` and `CHORDS`.

## Put it on Vercel

Import the folder's Git repo at vercel.com, or run `npx vercel` here. Vercel detects Vite, so there is nothing to configure.

**Anyone with the link can open the site and its photos.** It asks search engines not to list it, but it has no password.

## Credit

Grew out of "I miss you, a universe of words" by [@arpita_techai](https://instagram.com/arpita_techai), from [creative-code-reels](https://github.com/Argupta99/creative-code-reels).
