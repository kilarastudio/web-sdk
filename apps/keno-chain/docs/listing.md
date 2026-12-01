# Keno Chain: listing text

Tagline and description for Studio and Engine Insights, written in Engine's house style
(`reports/Riset media tagline deskripsi Engine.md`: one-sentence tagline ending on the max win;
four flat paragraphs: what the game is, the signature mechanic with a worked example, the bonus
modes, modes and prices with RTP and max win; British spelling, no exclamation marks, no
superlatives).

Facts come from `src/game/config.ts` (written from `math-sdk/games/keno_chain`), mode names and
wording from `src/game/betModeMeta.ts` and the rules screen. Change this file whenever any of
those change.

## Tagline

A deep-sea keno on a 40-number board where hits in a row chain into a streak multiplier of up to ×25, lucky numbers multiply the win, a live chain draws extra balls, bonus rounds carry one chain across five draws up to ×100, and the top win is 100,000× the base bet.

(52 words, 266 characters; Studio allows 400.)

## Description

Keno Chain is a deep-sea keno game from Kilara in which the order of the draw matters. Pick 4, 6, 8 or 10 of the 40 numbers on the board and choose a risk: Calm, Bold, Wild or Yolo. Ten numbers are drawn one at a time, without repeats, and every drawn number you picked is a hit, marked with a pearl. A round wins the win-table value for its number of hits, multiplied by the streak multiplier and the lucky multiplier.

Hits drawn one after another form a chain, and the best run of the round sets the streak multiplier on a ladder of ×1, ×2, ×3, ×5, ×10, ×15 and ×25. A miss ends the run. Each round also marks one lucky number you did not pick, showing ×2, ×3, ×5 or ×10; one round in five marks three. A lucky ball does not break the chain, and the values of the lucky balls drawn add up. In Calm with 6 numbers, 6 hits are worth 13×; with three of them in a row and a ×5 lucky ball, the round wins 13 × 3 × 5 = 195× the bet. If the chain is alive after the last ball, extra balls are drawn until one misses, up to five.

Two bonus modes play differently. One bonus round is five draws of ten numbers on the same 8 or 10 picks. Every hit adds a link to a chain that is never lost and carries from draw to draw, and every three links raise the chain multiplier: ×1, ×2, ×3, ×5, ×10, ×25, ×50, ×100. Each draw wins its hits × the chain multiplier × the lucky multiplier. In Unbroken Chain with 8 numbers, a draw with 5 hits that takes the chain to 15 links wins 1.9 × 25 = 47.5× the base bet. Golden Chain starts with six links (×3) and marks three lucky numbers in every draw.

Calm, Bold, Wild and Yolo cost 1× the bet, and volatility rises with the risk and with the number of picks. Unbroken Chain costs 10× and Golden Chain 100×. That makes 20 modes, with RTP between 96.53% and 96.67%. The max win is 1,000× the bet in Calm, 5,000× in Bold, 15,000× in Wild, 50,000× in Yolo, 50,000× the base bet in Unbroken Chain and 100,000× the base bet in Golden Chain.

(394 words, 1964 characters, four paragraphs; Studio allows 2,000.)

Updated 2026-12-01 for the five-draw bonus rounds (math v4): the third paragraph, the tagline's
bonus clause, and the RTP range.

## Banner

`output/kilara-keno/banner/banner.png` (workspace folder; 16:9, 2880×1620; the row with the pearls and the lucky number lies on the centre line, so wide and square crops keep it). Built by `build.py` beside it.
