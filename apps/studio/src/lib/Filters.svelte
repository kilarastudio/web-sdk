<script lang="ts" module>
	// The readability checks (the studio's symbol rule): every symbol must still be told apart in
	// grey, blurred the way a spinning reel blurs it, and to the three kinds of colour blindness.
	export const VIEWS = [
		{ id: 'normal', label: 'Normal' },
		{ id: 'gray', label: 'Grey' },
		{ id: 'spin', label: 'Spin blur' },
		{ id: 'small', label: 'Phone size' },
		{ id: 'protan', label: 'Protan' },
		{ id: 'deutan', label: 'Deutan' },
		{ id: 'tritan', label: 'Tritan' },
	] as const;
	export type View = (typeof VIEWS)[number]['id'];

	export const filterFor = (view: View) =>
		({
			normal: 'none',
			small: 'none',
			gray: 'grayscale(1)',
			spin: 'url(#studio-spin)',
			protan: 'url(#studio-protan)',
			deutan: 'url(#studio-deutan)',
			tritan: 'url(#studio-tritan)',
		})[view];
</script>

<!-- Machado et al. (2009) simulation matrices at full severity -->
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
	<defs>
		<filter id="studio-spin" x="-10%" y="-30%" width="120%" height="160%">
			<feGaussianBlur stdDeviation="0 7" />
		</filter>
		<filter id="studio-protan" color-interpolation-filters="linearRGB">
			<feColorMatrix
				type="matrix"
				values="0.152 1.053 -0.205 0 0  0.115 0.786 0.099 0 0  -0.004 -0.048 1.052 0 0  0 0 0 1 0"
			/>
		</filter>
		<filter id="studio-deutan" color-interpolation-filters="linearRGB">
			<feColorMatrix
				type="matrix"
				values="0.367 0.861 -0.228 0 0  0.280 0.673 0.047 0 0  -0.012 0.043 0.969 0 0  0 0 0 1 0"
			/>
		</filter>
		<filter id="studio-tritan" color-interpolation-filters="linearRGB">
			<feColorMatrix
				type="matrix"
				values="1.256 -0.077 -0.179 0 0  -0.078 0.931 0.148 0 0  0.005 0.691 0.304 0 0  0 0 0 1 0"
			/>
		</filter>
	</defs>
</svg>
