// The game's config, from the math: written by scripts/sync_math_config.py from
// math-sdk/games/floppy_rabbit/library/configs/config_fe_floppy_rabbit.json. Do not edit by hand.
export default {
	"providerName": "kilara",
	"gameName": "floppy_rabbit",
	"gameID": "floppy_rabbit",
	"rtp": 0.967,
	"numReels": 5,
	"numRows": [
		4,
		4,
		4,
		4,
		4
	],
	"betModes": {
		"base": {
			"cost": 1.0,
			"feature": true,
			"buyBonus": false,
			"rtp": 0.967,
			"max_win": 25000.0
		},
		"pillow_hunt": {
			"cost": 3.0,
			"feature": true,
			"buyBonus": false,
			"rtp": 0.967,
			"max_win": 25000.0
		},
		"flop_spin": {
			"cost": 2.3,
			"feature": true,
			"buyBonus": false,
			"rtp": 0.967,
			"max_win": 25000.0
		},
		"flop_time": {
			"cost": 139.0,
			"feature": false,
			"buyBonus": true,
			"rtp": 0.967,
			"max_win": 25000.0
		},
		"snuggle": {
			"cost": 235.0,
			"feature": false,
			"buyBonus": true,
			"rtp": 0.967,
			"max_win": 25000.0
		},
		"fluffle": {
			"cost": 1000.0,
			"feature": false,
			"buyBonus": true,
			"rtp": 0.967,
			"max_win": 25000.0
		}
	},
	"symbols": {
		"H1": {
			"paytable": [
				{
					"3": 0.2
				},
				{
					"4": 0.5
				},
				{
					"5": 1.0
				}
			]
		},
		"H2": {
			"paytable": [
				{
					"3": 0.2
				},
				{
					"4": 0.4
				},
				{
					"5": 0.8
				}
			]
		},
		"H3": {
			"paytable": [
				{
					"3": 0.1
				},
				{
					"4": 0.3
				},
				{
					"5": 0.6
				}
			]
		},
		"H4": {
			"paytable": [
				{
					"3": 0.1
				},
				{
					"4": 0.2
				},
				{
					"5": 0.5
				}
			]
		},
		"L1": {
			"paytable": [
				{
					"3": 0.1
				},
				{
					"4": 0.2
				},
				{
					"5": 0.4
				}
			]
		},
		"L2": {
			"paytable": [
				{
					"3": 0.1
				},
				{
					"4": 0.2
				},
				{
					"5": 0.3
				}
			]
		},
		"L3": {
			"paytable": [
				{
					"3": 0.1
				},
				{
					"4": 0.2
				},
				{
					"5": 0.3
				}
			]
		},
		"L4": {
			"paytable": [
				{
					"3": 0.1
				},
				{
					"4": 0.2
				},
				{
					"5": 0.3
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
