// The game's config, from the math: written by scripts/sync_math_config.py from
// math-sdk/games/keno_chain (game_config.py and library/publish_files). Do not edit by hand.
export default {
	"gameID": "keno_chain",
	"boardNumbers": 40,
	"pickSizes": [
		4,
		6,
		8,
		10
	],
	"levels": [
		"calm",
		"bold",
		"wild",
		"yolo",
		"chain",
		"chainmax"
	],
	"premiumLevels": [
		"chain",
		"chainmax"
	],
	"bonus": {
		"levels": [
			"chain",
			"chainmax"
		],
		"draws": 5,
		"ladder": [
			1,
			2,
			3,
			5,
			10,
			25,
			50,
			100
		],
		"step": 3,
		"startRungs": {
			"chain": 0,
			"chainmax": 2
		}
	},
	"levelPicks": {
		"calm": [
			4,
			6,
			8,
			10
		],
		"bold": [
			4,
			6,
			8,
			10
		],
		"wild": [
			4,
			6,
			8,
			10
		],
		"yolo": [
			4,
			6,
			8,
			10
		],
		"chain": [
			8,
			10
		],
		"chainmax": [
			8,
			10
		]
	},
	"levelKilau": {
		"calm": 1,
		"bold": 1,
		"wild": 1,
		"yolo": 1,
		"chain": 1,
		"chainmax": 3
	},
	"kilauRound": {
		"levels": [
			"calm",
			"bold",
			"wild",
			"yolo"
		],
		"numbers": 3,
		"share": [
			1,
			5
		]
	},
	"levelDraws": {
		"calm": 10,
		"bold": 10,
		"wild": 10,
		"yolo": 10,
		"chain": 10,
		"chainmax": 10
	},
	"levelCost": {
		"calm": 1.0,
		"bold": 1.0,
		"wild": 1.0,
		"yolo": 1.0,
		"chain": 10.0,
		"chainmax": 100.0
	},
	"ladder": [
		1,
		2,
		3,
		5,
		10,
		15,
		25
	],
	"maxExtra": 5,
	"luckyValues": [
		2,
		3,
		5,
		10
	],
	"wincap": 100000,
	"betModes": {
		"calm_4": {
			"level": "calm",
			"picks": 4,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 3,
			"cost": 1.0,
			"rtp": 0.966223,
			"maxWin": 150.0,
			"payTable": [
				0,
				0.4,
				1,
				1.4,
				2.7
			]
		},
		"calm_6": {
			"level": "calm",
			"picks": 6,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 3,
			"cost": 1.0,
			"rtp": 0.966701,
			"maxWin": 400.0,
			"payTable": [
				0,
				0.4,
				0.5,
				0.6,
				0.9,
				1.5,
				13
			]
		},
		"calm_8": {
			"level": "calm",
			"picks": 8,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 3,
			"cost": 1.0,
			"rtp": 0.966223,
			"maxWin": 750.0,
			"payTable": [
				0,
				0.2,
				0.3,
				0.5,
				0.6,
				0.9,
				1.6,
				4.5,
				32
			]
		},
		"calm_10": {
			"level": "calm",
			"picks": 10,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 3,
			"cost": 1.0,
			"rtp": 0.965316,
			"maxWin": 1000.0,
			"payTable": [
				0,
				0,
				0.2,
				0.3,
				0.4,
				0.7,
				1.0,
				1.6,
				2.8,
				4.0,
				35
			]
		},
		"bold_4": {
			"level": "bold",
			"picks": 4,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 3,
			"cost": 1.0,
			"rtp": 0.966017,
			"maxWin": 500.0,
			"payTable": [
				0,
				0,
				1.2,
				2.7,
				9.3
			]
		},
		"bold_6": {
			"level": "bold",
			"picks": 6,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 3,
			"cost": 1.0,
			"rtp": 0.966012,
			"maxWin": 2500.0,
			"payTable": [
				0,
				0,
				0.5,
				0.6,
				2.4,
				8.1,
				24
			]
		},
		"bold_8": {
			"level": "bold",
			"picks": 8,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 3,
			"cost": 1.0,
			"rtp": 0.96673,
			"maxWin": 3000.0,
			"payTable": [
				0,
				0,
				0.3,
				0.5,
				0.6,
				1.1,
				4.6,
				12,
				95
			]
		},
		"bold_10": {
			"level": "bold",
			"picks": 10,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 3,
			"cost": 1.0,
			"rtp": 0.966715,
			"maxWin": 5000.0,
			"payTable": [
				0,
				0,
				0,
				0.3,
				0.5,
				0.6,
				1.3,
				3.5,
				6.4,
				49,
				285
			]
		},
		"wild_4": {
			"level": "wild",
			"picks": 4,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 3,
			"cost": 1.0,
			"rtp": 0.966365,
			"maxWin": 1500.0,
			"payTable": [
				0,
				0,
				0.5,
				4.1,
				24
			]
		},
		"wild_6": {
			"level": "wild",
			"picks": 6,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 3,
			"cost": 1.0,
			"rtp": 0.965953,
			"maxWin": 7500.0,
			"payTable": [
				0,
				0,
				0,
				1.1,
				2.9,
				12,
				71
			]
		},
		"wild_8": {
			"level": "wild",
			"picks": 8,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 3,
			"cost": 1.0,
			"rtp": 0.966364,
			"maxWin": 10000.0,
			"payTable": [
				0,
				0,
				0,
				0.5,
				0.6,
				2.3,
				8.3,
				26.5,
				175
			]
		},
		"wild_10": {
			"level": "wild",
			"picks": 10,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 3,
			"cost": 1.0,
			"rtp": 0.966582,
			"maxWin": 15000.0,
			"payTable": [
				0,
				0,
				0,
				0,
				0.8,
				1,
				1.2,
				1.4,
				7.9,
				71,
				635
			]
		},
		"yolo_4": {
			"level": "yolo",
			"picks": 4,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 3,
			"cost": 1.0,
			"rtp": 0.96634,
			"maxWin": 2500.0,
			"payTable": [
				0,
				0,
				0.3,
				3.1,
				44
			]
		},
		"yolo_6": {
			"level": "yolo",
			"picks": 6,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 3,
			"cost": 1.0,
			"rtp": 0.965657,
			"maxWin": 20000.0,
			"payTable": [
				0,
				0,
				0,
				0.4,
				3.1,
				20.5,
				190
			]
		},
		"yolo_8": {
			"level": "yolo",
			"picks": 8,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 3,
			"cost": 1.0,
			"rtp": 0.965705,
			"maxWin": 50000.0,
			"payTable": [
				0,
				0,
				0,
				0.2,
				0.3,
				2.9,
				9.1,
				100,
				570
			]
		},
		"yolo_10": {
			"level": "yolo",
			"picks": 10,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 3,
			"cost": 1.0,
			"rtp": 0.965503,
			"maxWin": 50000.0,
			"payTable": [
				0,
				0,
				0,
				0,
				0.2,
				0.4,
				1.9,
				9.5,
				53,
				275,
				1850
			]
		},
		"chain_8": {
			"level": "chain",
			"picks": 8,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 1,
			"cost": 10.0,
			"rtp": 0.966546,
			"maxWin": 50000.0,
			"payTable": [
				0,
				0,
				0.3,
				0.5,
				0.7,
				1.9,
				10,
				165,
				2500
			]
		},
		"chain_10": {
			"level": "chain",
			"picks": 10,
			"draws": 10,
			"kilau": 1,
			"kilauMost": 1,
			"cost": 10.0,
			"rtp": 0.965645,
			"maxWin": 50000.0,
			"payTable": [
				0,
				0,
				0.1,
				0.2,
				0.4,
				0.7,
				1.2,
				7.5,
				130,
				1500,
				5000
			]
		},
		"chainmax_8": {
			"level": "chainmax",
			"picks": 8,
			"draws": 10,
			"kilau": 3,
			"kilauMost": 3,
			"cost": 100.0,
			"rtp": 0.966338,
			"maxWin": 100000.0,
			"payTable": [
				0,
				0,
				0.5,
				0.7,
				1.0,
				2.7,
				13.5,
				200,
				5000
			]
		},
		"chainmax_10": {
			"level": "chainmax",
			"picks": 10,
			"draws": 10,
			"kilau": 3,
			"kilauMost": 3,
			"cost": 100.0,
			"rtp": 0.965682,
			"maxWin": 100000.0,
			"payTable": [
				0,
				0,
				0.2,
				0.3,
				0.5,
				1.1,
				2.5,
				13,
				170,
				5000,
				5000
			]
		}
	}
} as const;
