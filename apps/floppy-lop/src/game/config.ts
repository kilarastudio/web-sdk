// The game's config, from the math: written by scripts/sync_math_config.py from
// math-sdk/games/floppy_lop/library/configs/config_fe_floppy_lop.json. Do not edit by hand.
export default {
	"providerName": "kilara",
	"gameName": "floppy_lop",
	"gameID": "floppy_lop",
	"rtp": 0.967,
	"numReels": 5,
	"numRows": [
		5,
		5,
		5,
		5,
		5
	],
	"betModes": {
		"base": {
			"cost": 1.0,
			"feature": true,
			"buyBonus": false,
			"rtp": 0.967,
			"max_win": 50000.0
		},
		"pillow_hunt": {
			"cost": 3.0,
			"feature": true,
			"buyBonus": false,
			"rtp": 0.967,
			"max_win": 50000.0
		},
		"flop_spin": {
			"cost": 3.7,
			"feature": true,
			"buyBonus": false,
			"rtp": 0.967,
			"max_win": 50000.0
		},
		"flop_time": {
			"cost": 140.0,
			"feature": false,
			"buyBonus": true,
			"rtp": 0.967,
			"max_win": 50000.0
		},
		"snuggle": {
			"cost": 300.0,
			"feature": false,
			"buyBonus": true,
			"rtp": 0.967,
			"max_win": 50000.0
		},
		"fluffle": {
			"cost": 1000.0,
			"feature": false,
			"buyBonus": true,
			"rtp": 0.967,
			"max_win": 50000.0
		}
	},
	"paylines": {
		"1": [
			0,
			0,
			0,
			0,
			0
		],
		"2": [
			1,
			1,
			1,
			1,
			1
		],
		"3": [
			2,
			2,
			2,
			2,
			2
		],
		"4": [
			3,
			3,
			3,
			3,
			3
		],
		"5": [
			4,
			4,
			4,
			4,
			4
		],
		"6": [
			0,
			1,
			2,
			1,
			0
		],
		"7": [
			4,
			3,
			2,
			3,
			4
		],
		"8": [
			1,
			2,
			3,
			2,
			1
		],
		"9": [
			3,
			2,
			1,
			2,
			3
		],
		"10": [
			2,
			1,
			0,
			1,
			2
		],
		"11": [
			2,
			3,
			4,
			3,
			2
		],
		"12": [
			0,
			0,
			1,
			0,
			0
		],
		"13": [
			4,
			4,
			3,
			4,
			4
		],
		"14": [
			1,
			0,
			0,
			0,
			1
		],
		"15": [
			3,
			4,
			4,
			4,
			3
		]
	},
	"symbols": {
		"H1": {
			"paytable": [
				{
					"3": 1.2
				},
				{
					"4": 4.0
				},
				{
					"5": 12.0
				}
			]
		},
		"H2": {
			"paytable": [
				{
					"3": 0.8
				},
				{
					"4": 2.5
				},
				{
					"5": 8.0
				}
			]
		},
		"H3": {
			"paytable": [
				{
					"3": 0.6
				},
				{
					"4": 2.0
				},
				{
					"5": 5.0
				}
			]
		},
		"H4": {
			"paytable": [
				{
					"3": 0.5
				},
				{
					"4": 1.2
				},
				{
					"5": 4.0
				}
			]
		},
		"L1": {
			"paytable": [
				{
					"3": 0.3
				},
				{
					"4": 0.6
				},
				{
					"5": 2.0
				}
			]
		},
		"L2": {
			"paytable": [
				{
					"3": 0.2
				},
				{
					"4": 0.6
				},
				{
					"5": 1.5
				}
			]
		},
		"L3": {
			"paytable": [
				{
					"3": 0.2
				},
				{
					"4": 0.5
				},
				{
					"5": 1.2
				}
			]
		},
		"L4": {
			"paytable": [
				{
					"3": 0.2
				},
				{
					"4": 0.5
				},
				{
					"5": 1.2
				}
			]
		},
		"W": {
			"paytable": null,
			"special_properties": [
				"wild"
			]
		},
		"S": {
			"paytable": null,
			"special_properties": [
				"scatter"
			]
		}
	},
	"gameTypes": [
		"basegame",
		"freegame"
	]
} as const;
