import * as PIXI from 'pixi.js';

import { PALETTE } from './constants';

// What drifts through the win and feature screens besides the pillow's stuffing (game/feather.ts):
// things of a lazy afternoon nap in the meadow, each with its own moment (2026-12-07: the
// reviewers found puffs the only effect in the game, and puffs over the titles).
//   seed    a dandelion seed: a round white fluff ball on a thin stalk, it rises and sails
//   leaf    a leaf of the big tree, green at midday or gold at dusk: it flutters and turns over
//   shaft   a soft beam of low sun, warm, added onto the picture
// Each kind is one picture drawn once on a 2D canvas and shared by every sprite, so a screen full
// of them costs one draw each and no geometry is built while they fly. Outlines are the game's
// navy, as on every drawn thing. No sparkles, glints or light specks (studio rule): the beams
// are long and soft, never points.

// the size each picture is drawn at, in px of its canvas; a sprite of it is scaled to board units
const DRAWN = 2;
const textures = new Map<string, PIXI.Texture>();

const paint = (
	key: string,
	width: number,
	height: number,
	draw: (g: CanvasRenderingContext2D) => void,
) => {
	let texture = textures.get(key);
	if (!texture) {
		const canvas = document.createElement('canvas');
		canvas.width = width * DRAWN;
		canvas.height = height * DRAWN;
		const g = canvas.getContext('2d')!;
		g.scale(DRAWN, DRAWN);
		draw(g);
		texture = PIXI.Texture.from(canvas);
		textures.set(key, texture);
	}
	return texture;
};

const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;
const NAVY = hex(PALETTE.outline);
const CREAM = '#fff6e2';

// a dandelion seed, 44 × 60 units: a round white fluff ball (the parachute: many fine hairs that
// read as one soft ball) on a short thin stalk, the seed hanging below. 2026-12-07 blind review:
// the first drawing, nine navy-outlined rays in a fan on a long stalk, read as a paper fan on a
// stick; a half-ball tried next read as a little umbrella. The ball is round, its rim fuzzy (hair
// tips past a soft edge), with a soft navy halo so it stands on a light cell.
const seedTexture = () =>
	paint('seed', 44, 60, (g) => {
		const ball = { x: 22, y: 18, radius: 11 };
		g.lineCap = 'round';
		// stalk and seed: thin, a soft line rather than an outline
		const stalk = (width: number, color: string) => {
			g.strokeStyle = color;
			g.lineWidth = width;
			g.beginPath();
			g.moveTo(ball.x, ball.y + ball.radius - 2);
			g.lineTo(ball.x + 0.8, 49);
			g.stroke();
		};
		stalk(3.6, 'rgba(42, 38, 58, 0.8)');
		stalk(1.8, '#cdb48a');
		g.fillStyle = NAVY;
		g.beginPath();
		g.ellipse(ball.x + 0.8, 51, 2.6, 4.6, 0, 0, Math.PI * 2);
		g.fill();
		g.fillStyle = '#a8794a';
		g.beginPath();
		g.ellipse(ball.x + 0.8, 51, 1.4, 3.3, 0, 0, Math.PI * 2);
		g.fill();
		// the halo, then the ball: white in its middle, soft at its edge
		const halo = g.createRadialGradient(
			ball.x,
			ball.y,
			ball.radius * 0.7,
			ball.x,
			ball.y,
			ball.radius + 8,
		);
		halo.addColorStop(0, 'rgba(42, 38, 58, 0.42)');
		halo.addColorStop(1, 'rgba(42, 38, 58, 0)');
		g.fillStyle = halo;
		g.beginPath();
		g.arc(ball.x, ball.y, ball.radius + 8, 0, Math.PI * 2);
		g.fill();
		const fill = g.createRadialGradient(ball.x - 3, ball.y - 4, 1, ball.x, ball.y, ball.radius);
		fill.addColorStop(0, 'rgba(255, 255, 253, 1)');
		fill.addColorStop(0.65, 'rgba(255, 249, 236, 0.95)');
		fill.addColorStop(1, 'rgba(244, 233, 212, 0.75)');
		g.fillStyle = fill;
		g.beginPath();
		g.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
		g.fill();
		// the hairs: from the middle out past the edge, all round, so the rim is fuzzy
		g.strokeStyle = CREAM;
		g.lineWidth = 1;
		for (let i = 0; i < 28; i++) {
			const angle = (Math.PI * 2 * i) / 28 + (i % 2) * 0.06;
			const reach = ball.radius + 3 + (i % 3) * 1.6;
			g.beginPath();
			g.moveTo(ball.x + Math.cos(angle) * 4, ball.y + Math.sin(angle) * 4);
			g.lineTo(ball.x + Math.cos(angle) * reach, ball.y + Math.sin(angle) * reach);
			g.stroke();
		}
	});

// a soft round light, 200 × 200 units, brightest in its middle and gone well before its rim (no
// edge, no ring): added behind the big win's rabbit and words, so they stand in their own light
const haloTexture = () =>
	paint('halo', 200, 200, (g) => {
		const round = g.createRadialGradient(100, 100, 0, 100, 100, 100);
		round.addColorStop(0, 'rgba(255, 240, 214, 1)');
		round.addColorStop(0.35, 'rgba(255, 240, 214, 0.55)');
		round.addColorStop(0.7, 'rgba(255, 240, 214, 0.14)');
		round.addColorStop(1, 'rgba(255, 240, 214, 0)');
		g.fillStyle = round;
		g.fillRect(0, 0, 200, 200);
	});

// a leaf, 60 × 34 units, its stem to the left: two tones split along the midrib, the outline
const LEAF_TONES = {
	green: { light: '#8fc163', dark: '#679a45', rib: '#4f7d36' },
	gold: { light: '#f0b85a', dark: '#c98a35', rib: '#9a6526' },
};
const leafTexture = (tone: keyof typeof LEAF_TONES) =>
	paint(`leaf-${tone}`, 60, 34, (g) => {
		const colors = LEAF_TONES[tone];
		const outline = () => {
			g.beginPath();
			g.moveTo(8, 17);
			g.bezierCurveTo(20, 1, 44, 2, 56, 15);
			g.bezierCurveTo(44, 31, 20, 33, 8, 17);
			g.closePath();
		};
		g.lineJoin = 'round';
		g.lineCap = 'round';
		// stem
		g.strokeStyle = NAVY;
		g.lineWidth = 4.4;
		g.beginPath();
		g.moveTo(2, 19);
		g.lineTo(9, 17);
		g.stroke();
		outline();
		g.fillStyle = colors.light;
		g.fill();
		// the lower half in shade
		g.save();
		outline();
		g.clip();
		g.fillStyle = colors.dark;
		g.beginPath();
		g.moveTo(6, 17);
		g.bezierCurveTo(24, 19, 40, 18, 58, 15);
		g.lineTo(58, 34);
		g.lineTo(6, 34);
		g.fill();
		g.restore();
		outline();
		g.strokeStyle = NAVY;
		g.lineWidth = 3.2;
		g.stroke();
		g.strokeStyle = colors.rib;
		g.lineWidth = 1.6;
		g.beginPath();
		g.moveTo(10, 17);
		g.bezierCurveTo(24, 18, 40, 17, 52, 15);
		g.stroke();
	});

// a beam of low sun, 120 × 600 units: brightest at its top and along its middle, fading to
// nothing at its sides and its foot
const shaftTexture = () =>
	paint('shaft', 120, 600, (g) => {
		const across = g.createLinearGradient(0, 0, 120, 0);
		across.addColorStop(0, 'rgba(255, 226, 170, 0)');
		across.addColorStop(0.5, 'rgba(255, 226, 170, 1)');
		across.addColorStop(1, 'rgba(255, 226, 170, 0)');
		g.fillStyle = across;
		g.fillRect(0, 0, 120, 600);
		g.globalCompositeOperation = 'destination-in';
		const down = g.createLinearGradient(0, 0, 0, 600);
		down.addColorStop(0, 'rgba(0, 0, 0, 0.9)');
		down.addColorStop(0.35, 'rgba(0, 0, 0, 0.55)');
		down.addColorStop(1, 'rgba(0, 0, 0, 0)');
		g.fillStyle = down;
		g.fillRect(0, 0, 120, 600);
	});

// a soft round shade, 200 × 200 units, darkest in its middle and gone at its rim: laid under
// words on the board for a moment so they stand clear of the symbols without a panel
const shadeTexture = () =>
	paint('shade', 200, 200, (g) => {
		const round = g.createRadialGradient(100, 100, 0, 100, 100, 100);
		round.addColorStop(0, 'rgba(14, 16, 20, 1)');
		round.addColorStop(0.45, 'rgba(14, 16, 20, 0.75)');
		round.addColorStop(1, 'rgba(14, 16, 20, 0)');
		g.fillStyle = round;
		g.fillRect(0, 0, 200, 200);
	});

export type AirKind = 'seed' | 'leaf' | 'leafGold' | 'shaft' | 'shade' | 'halo';

// one sprite of a kind, hidden until it is posed; anchored at its middle (a beam at its top)
export const airSprite = (kind: AirKind) => {
	const texture =
		kind === 'seed'
			? seedTexture()
			: kind === 'shade'
				? shadeTexture()
				: kind === 'shaft'
					? shaftTexture()
					: kind === 'halo'
						? haloTexture()
						: leafTexture(kind === 'leafGold' ? 'gold' : 'green');
	const sprite = new PIXI.Sprite(texture);
	sprite.scale.set(1 / DRAWN);
	if (kind === 'shaft') {
		sprite.anchor.set(0.5, 0);
		sprite.blendMode = 'add';
	} else sprite.anchor.set(0.5);
	if (kind === 'halo') sprite.blendMode = 'add';
	sprite.visible = false;
	return sprite;
};

// the scale of a sprite drawn `size` times its own size, at `unit` px per board unit
export const airScale = (unit: number, size: number) => (unit * size) / DRAWN;

// A leaf in the wind at `life` 0..1 of its flight: it flutters (turns over about its long axis,
// which shows as its width going through zero and its other face) and rocks as it goes.
export const flutter = (
	sprite: PIXI.Sprite,
	life: number,
	phase: number,
	scale: number,
	spin = 1,
) => {
	const turn = Math.cos(life * 9 * spin + phase);
	sprite.scale.set(scale * (0.25 + 0.75 * Math.abs(turn)) * Math.sign(turn || 1), scale);
	sprite.rotation = phase + Math.sin(life * 5 + phase) * 0.7 + life * 2.2 * spin;
};

// a seed sails: it sways under its parachute about the parachute, a little and slowly
export const sail = (sprite: PIXI.Sprite, life: number, phase: number, scale: number) => {
	sprite.scale.set(scale);
	sprite.rotation = 0.35 * Math.sin(life * 6 + phase);
};

// fades a particle in at the start of its life and out at its end
export const lifeAlpha = (life: number, fadeIn = 0.08, fadeOut = 0.3) =>
	Math.max(0, Math.min(1, life / fadeIn, (1 - life) / fadeOut));

// Pre-paints every shared airborne texture during loading so the first win never stalls to paint
// radial gradients or upload them to the GPU.
export const warmAirSources = (): PIXI.TextureSource[] => {
	seedTexture();
	haloTexture();
	leafTexture('green');
	leafTexture('gold');
	shaftTexture();
	shadeTexture();
	return [...new Set([...textures.values()].map((texture) => texture.source))];
};
