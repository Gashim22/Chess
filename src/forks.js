export const forks = {
  "sicilian/najdorf": {
    "start": "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6",
    "total": 315,
    "branches": [
      {
        "move": "Be2",
        "frequency": 35,
        "answers": [
          "e5 Nb3 Be7 O-O Be6 f4",
          "h6 Be3 e5 Nb3 Be7 Qd2"
        ],
        "lower": 3
      },
      {
        "move": "Bg5",
        "frequency": 70,
        "answers": [
          "e6 f4",
          "Nbd7 f4 h6",
          "Nc6 Qd3 e6 Nxc6",
          "Bd7 Bxf6 gxf6 Bc4 h5 Nf5"
        ],
        "lower": 8
      },
      {
        "move": "Be3",
        "frequency": 58,
        "answers": [
          "e5 Nb3 Be7 Be2 Be6 f4",
          "Ng4 Bc1 Nf6 g3 e6 Bg2",
          "Nc6 Be2 e5 Nb3 Be7 Nd5",
          "e6 Be2 Nbd7 g4 h6 f4"
        ],
        "lower": 4
      }
    ],
    "lower": 44
  },
  "sicilian/dragon": {
    "start": "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6",
    "total": 101,
    "branches": [
      {
        "move": "Be3",
        "frequency": 45,
        "answers": [
          "Nc6 f3 h5 Qd2 Nxd4 Bxd4",
          "Bg7 f3",
          "Bd7 f3 h5 Qd2 Nc6 O-O-O",
          "a6 Qd2 Bg7 f3 h5 h3"
        ],
        "lower": 5
      },
      {
        "move": "Bc4",
        "frequency": 20,
        "answers": [
          "Bg7 Bb3 O-O f3 Nbd7 Be3",
          "a6 f3 Qc7 Qe2 Nbd7 Be3",
          "Nbd7 Bg5 a6 Qd2 h6 Be3"
        ],
        "lower": 2
      },
      {
        "move": "Be2",
        "frequency": 11,
        "answers": [
          "Nc6 Be3 Bg7 O-O Nxd4 Bxd4",
          "Bg7 Be3 Nc6 Qd2 O-O O-O-O",
          "Bd7 Be3"
        ],
        "lower": 1
      }
    ],
    "lower": 13
  },
  "spanish/closed": {
    "start": "e4 e5 Nf3 Nc6 Bb5 a6 Ba4",
    "total": 363,
    "branches": [
      {
        "move": "Nf6",
        "frequency": 211,
        "answers": [
          "O-O Be7 Re1 b5 Bb3 O-O",
          "Nc3 d6 Bxc6+ bxc6 d4 exd4",
          "d3 Bc5 O-O b5 Bb3 d6",
          "d4 exd4"
        ],
        "lower": 27
      },
      {
        "move": "b5",
        "frequency": 83,
        "answers": [
          "Bb3 Nf6 d4 d6 c3 Be7"
        ],
        "lower": 41
      },
      {
        "move": "d6",
        "frequency": 33,
        "answers": [
          "c3 Nf6 d4 Bd7 Bc2 exd4",
          "O-O Nf6 Re1 b5 Bb3 Bg4",
          "c4 Bg4",
          "d4 b5 Bb3 Nxd4 Nxd4 exd4"
        ],
        "lower": 7
      }
    ],
    "lower": 90
  },
  "spanish/berlin": {
    "start": "e4 e5 Nf3 Nc6 Bb5",
    "total": 2098,
    "branches": [
      {
        "move": "Nf6",
        "frequency": 351,
        "answers": [
          "O-O Nxe4 d4 Nd6 Bxc6 dxc6",
          "d3 Bc5",
          "Nc3 Bd6 O-O O-O d3 h6",
          "Bxc6 dxc6 Nc3 Bg4 h3 Bh5"
        ],
        "lower": 208
      },
      {
        "move": "a6",
        "frequency": 585,
        "answers": [
          "Ba4 Nf6 O-O Be7 Re1 b5",
          "Bxc6 dxc6 Nc3 f6 d4 exd4",
          "Bc4 Nf6 d3 Bc5 O-O d6"
        ],
        "lower": 214
      },
      {
        "move": "d6",
        "frequency": 443,
        "answers": [
          "d4 exd4",
          "Nc3 Nf6 d4 exd4 Nxd4 Bd7",
          "O-O Nf6 d4 exd4 Nxd4 Bd7",
          "c3 a6 Ba4 Nf6 d4 Bd7"
        ],
        "lower": 244
      }
    ],
    "lower": 1082
  },
  "london/classical": {
    "start": "d4 d5 Nf3 Nf6 Bf4",
    "total": 137,
    "branches": [
      {
        "move": "e6",
        "frequency": 33,
        "answers": [
          "e3 c5 c3 Bd6 Bb5+ Nc6",
          "Nbd2 Bd6 e3 O-O Bxd6 cxd6",
          "c3 Bd6 Bg3 c5 e3 O-O",
          "a4 Be7 e3 c5 Nbd2 Nc6"
        ],
        "lower": 5
      },
      {
        "move": "Bf5",
        "frequency": 34,
        "answers": [
          "c4 dxc4 e3 Nd5 Bxc4 Nxf4",
          "e3 e6",
          "Nbd2 Nc6 c3 e6 e3 Bd6",
          "h3 e6 e3 c5 Bxb8 Rxb8"
        ],
        "lower": 18
      },
      {
        "move": "Nc6",
        "frequency": 21,
        "answers": [
          "e3 Bg4 h3 Bh5 c4 e6",
          "c4 Bg4",
          "Nbd2 Nh5 Bg3 Bf5 c3 Nxg3",
          "c3 Bf5 Nh4 Bd7 e3 Ne4"
        ],
        "lower": 14
      }
    ],
    "lower": 48
  },
  "london/vs_kid": {
    "start": "d4 Nf6 Nf3 g6 Bf4",
    "total": 57,
    "branches": [
      {
        "move": "Bg7",
        "frequency": 54,
        "answers": [
          "Nbd2 c5 c3 cxd4 cxd4 Nh5",
          "Nc3 d5 e3 O-O Be2 c5",
          "e3 O-O c3 d6 h3 Nbd7",
          "c3 O-O Nbd2 Nh5 Be5 Bxe5"
        ],
        "lower": 17
      },
      {
        "move": "d5",
        "frequency": 1,
        "answers": [
          "c4 Bg7",
          "e3 Bg7",
          "h3 c5 c3 Nc6 e3 Qb6",
          "c3 Nh5 Be5 f6 Bg3 c6"
        ],
        "lower": 0
      },
      {
        "move": "c6",
        "frequency": 1,
        "answers": [
          "c4 Nh5",
          "h3 Qb6 Nbd2 Qxb2 e4 d5",
          "Nc3 d5 h3 Qb6 Rb1 Ne4",
          "a4 d6 Nc3"
        ],
        "lower": 0
      }
    ],
    "lower": 17
  },
  "catalan/open": {
    "start": "d4 d5 c4 e6 Nf3 Nf6 g3 Be7 Bg2 O-O O-O",
    "total": 11,
    "branches": [
      {
        "move": "dxc4",
        "frequency": 1,
        "answers": [
          "Ne5 c5 dxc5 Bxc5 Nxc4 Nc6",
          "Qc2 b5 a4 b4 Ne5 Qxd4",
          "Qa4 a6 Qxc4 b5 Qc2 Bb7",
          "a4 c5"
        ],
        "lower": 0
      },
      {
        "move": "b6",
        "frequency": 6,
        "answers": [
          "cxd5 exd5 Nc3 Bb7 Ne5 Na6",
          "Nc3 Bb7",
          "Ne5 Bb7 Nc3 Nbd7 Bf4 Ne4",
          "Qa4 c6 Nc3 a6 Qb3 Bb7"
        ],
        "lower": 0
      },
      {
        "move": "Nbd7",
        "frequency": 1,
        "answers": [
          "Qc2 a5 Rd1 a4 c5 b6",
          "Qd3 c6 Nc3 b6 e4 Ba6",
          "b3 b6 Nc3 Bb7 Bb2 c5",
          "a3 c6 b3 b6 Nbd2 Bb7"
        ],
        "lower": 0
      }
    ],
    "lower": 0
  },
  "catalan/closed": {
    "start": "d4 d5 c4 e6 Nf3 Nf6 g3 Be7 Bg2 O-O O-O",
    "total": 11,
    "branches": [
      {
        "move": "c6",
        "frequency": 1,
        "answers": [
          "b3 b6 Qc2 c5 Nc3 Nc6",
          "Nc3 Nbd7 b3 Ne4 Qc2 Nxc3",
          "Qc2 dxc4 Qxc4 b5 Qc2 Bb7",
          "Nbd2 b6"
        ],
        "lower": 0
      },
      {
        "move": "b6",
        "frequency": 6,
        "answers": [
          "cxd5 exd5 Nc3 Bb7 Ne5 Na6",
          "Nc3 Bb7",
          "Ne5 Bb7 Nc3 Nbd7 Bf4 Ne4",
          "Qa4 c6 Nc3 a6 Qb3 Bb7"
        ],
        "lower": 0
      },
      {
        "move": "Nbd7",
        "frequency": 1,
        "answers": [
          "Qc2 a5 Rd1 a4 c5 b6",
          "Qd3 c6 Nc3 b6 e4 Ba6",
          "b3 b6 Nc3 Bb7 Bb2 c5",
          "a3 c6 b3 b6 Nbd2 Bb7"
        ],
        "lower": 0
      }
    ],
    "lower": 0
  },
  "grunfeld/exchange": {
    "start": "d4 Nf6 c4 g6 Nc3 d5",
    "total": 102,
    "branches": [
      {
        "move": "cxd5",
        "frequency": 46,
        "answers": [
          "Nxd5 e4 Nxc3 bxc3 c5 Nf3"
        ],
        "lower": 2
      },
      {
        "move": "Nf3",
        "frequency": 22,
        "answers": [
          "Bg7 h4 c5 dxc5 Na6 cxd5",
          "c6 e3 Bg7 Be2 dxc4 Bxc4"
        ],
        "lower": 2
      },
      {
        "move": "e3",
        "frequency": 11,
        "answers": [
          "Bg7 Nf3 O-O Bd2 c5 dxc5",
          "e6 Nf3 Bg7 Be2 O-O O-O",
          "a6 cxd5 Nxd5 Nf3 Bg7 Be2",
          "c6 Nf3 Bg7 Be2 O-O O-O"
        ],
        "lower": 0
      }
    ],
    "lower": 6
  },
  "grunfeld/russian": {
    "start": "d4 Nf6 c4 g6 Nc3 d5",
    "total": 102,
    "branches": [
      {
        "move": "Nf3",
        "frequency": 22,
        "answers": [
          "Bg7 h4 c5 dxc5 Na6 cxd5",
          "c6 e3 Bg7 Be2 dxc4 Bxc4"
        ],
        "lower": 2
      },
      {
        "move": "cxd5",
        "frequency": 46,
        "answers": [
          "Nxd5 e4 Nxc3 bxc3 c5 Nf3"
        ],
        "lower": 2
      },
      {
        "move": "e3",
        "frequency": 11,
        "answers": [
          "Bg7 Nf3 O-O Bd2 c5 dxc5",
          "e6 Nf3 Bg7 Be2 O-O O-O",
          "a6 cxd5 Nxd5 Nf3 Bg7 Be2",
          "c6 Nf3 Bg7 Be2 O-O O-O"
        ],
        "lower": 0
      }
    ],
    "lower": 6
  },
  "kid/classical_kid": {
    "start": "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6",
    "total": 151,
    "branches": [
      {
        "move": "Nf3",
        "frequency": 41,
        "answers": [
          "O-O Be2",
          "Bg4 Be2 Nfd7 Be3 Bxf3 Bxf3",
          "Na6 Be2 O-O h3 e5 d5",
          "a5 Be2 O-O Be3 e5 O-O"
        ],
        "lower": 8
      },
      {
        "move": "f4",
        "frequency": 26,
        "answers": [
          "c5 d5",
          "O-O Nf3 c5 d5 e6 Be2",
          "Na6 Nf3 O-O Be2 e5 dxe5"
        ],
        "lower": 4
      },
      {
        "move": "Be2",
        "frequency": 23,
        "answers": [
          "O-O Be3 c5 d5 e6 Nf3",
          "e5 dxe5 dxe5 Qxd8+ Kxd8 Nf3",
          "c5 d5 e6 Nf3 O-O Be3",
          "Nbd7 Nf3 e5 Be3 O-O d5"
        ],
        "lower": 2
      }
    ],
    "lower": 23
  },
  "kid/mar_del_plata": {
    "start": "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6",
    "total": 151,
    "branches": [
      {
        "move": "Nf3",
        "frequency": 41,
        "answers": [
          "O-O Be2",
          "Bg4 Be2 Nfd7 Be3 Bxf3 Bxf3",
          "Na6 Be2 O-O h3 e5 d5",
          "a5 Be2 O-O Be3 e5 O-O"
        ],
        "lower": 8
      },
      {
        "move": "f4",
        "frequency": 26,
        "answers": [
          "c5 d5",
          "O-O Nf3 c5 d5 e6 Be2",
          "Na6 Nf3 O-O Be2 e5 dxe5"
        ],
        "lower": 4
      },
      {
        "move": "Be2",
        "frequency": 23,
        "answers": [
          "O-O Be3 c5 d5 e6 Nf3",
          "e5 dxe5 dxe5 Qxd8+ Kxd8 Nf3",
          "c5 d5 e6 Nf3 O-O Be3",
          "Nbd7 Nf3 e5 Be3 O-O d5"
        ],
        "lower": 2
      }
    ],
    "lower": 23
  },
  "english/symmetric": {
    "start": "c4",
    "total": 2976,
    "branches": [
      {
        "move": "c5",
        "frequency": 316,
        "answers": [
          "Nf3 g6 d4 cxd4 Nxd4 Nc6",
          "Nc3 e6 Nf3 Nf6 g3 d5",
          "g3 Nc6 Bg2 g6 Nc3 Bg7",
          "e3 e6 d4 d5 Nf3 Nf6"
        ],
        "lower": 103
      },
      {
        "move": "e5",
        "frequency": 941,
        "answers": [
          "g3 Nf6 Bg2 c6 d4 exd4",
          "Nc3 Nf6 Nf3 Nc6 e3 d5",
          "a3 Nf6 Nc3 d5 cxd5 Nxd5",
          "e3 Nf6 Nc3 Bb4 Nge2 O-O"
        ],
        "lower": 431
      },
      {
        "move": "Nf6",
        "frequency": 535,
        "answers": [
          "d4 e6 Nf3 d5 Nc3 Nbd7",
          "Nf3 e6 g3 b6 Bg2 Bb7",
          "g3 e5",
          "Nc3 e5 Nf3 Nc6 a3 d5"
        ],
        "lower": 113
      }
    ],
    "lower": 1039
  },
  "english/e5_variation": {
    "start": "c4 e5 Nc3",
    "total": 530,
    "branches": [
      {
        "move": "Nf6",
        "frequency": 208,
        "answers": [
          "g3 Bb4 Bg2 O-O e4 d6",
          "Nf3 Nc6 e3 d5 cxd5 Nxd5",
          "e3 Nc6 Nf3 d5 cxd5 Nxd5",
          "a3 d5 cxd5 Nxd5 Nf3 Nc6"
        ],
        "lower": 88
      },
      {
        "move": "Nc6",
        "frequency": 102,
        "answers": [
          "g3 g6 Bg2 Bg7 d3 a5",
          "Nf3 Nf6 a3 g6 d3 d5",
          "e3 Nf6",
          "a3 Nge7 b4 g6 Bb2 Bg7"
        ],
        "lower": 42
      },
      {
        "move": "Bc5",
        "frequency": 62,
        "answers": [
          "e3 Bb4 Nge2 Nf6 a3 Bxc3",
          "Nf3 d6",
          "a3 Bd4 Qc2 Bxc3 Qxc3 d6",
          "g3 Nf6 Bg2 O-O Nf3 Nc6"
        ],
        "lower": 28
      }
    ],
    "lower": 228
  },
  "french/tarrasch": {
    "start": "e4 e6 d4 d5",
    "total": 1827,
    "branches": [
      {
        "move": "Nd2",
        "frequency": 153,
        "answers": [
          "c5 Ngf3 cxd4 exd5 Qxd5 Bc4",
          "a6 Ngf3",
          "Nd7 Ngf3 dxe4 Nxe4 Ngf6 Nxf6+",
          "dxe4 Nxe4 Nd7 Nf3 Ngf6 Nxf6+",
          "Nf6 e5 Nfd7 Bd3 c5"
        ],
        "lower": 7
      },
      {
        "move": "e5",
        "frequency": 692,
        "answers": [
          "c5 c3 Nc6 Nf3 Nge7 Bd3",
          "Ne7 c3 c5 Nf3 Nbc6 Bd3",
          "Bd7 Nf3 c5 c3 Nc6 a3",
          "Nh6 c3 c5 Nf3 Nc6 Bd3"
        ],
        "lower": 261
      },
      {
        "move": "exd5",
        "frequency": 536,
        "answers": [
          "exd5 Nf3 Nf6 Bd3 Bd6 h3"
        ],
        "lower": 131
      }
    ],
    "lower": 481
  },
  "french/winawer": {
    "start": "e4 e6 d4 d5",
    "total": 1827,
    "branches": [
      {
        "move": "Nc3",
        "frequency": 373,
        "answers": [
          "Nf6 Bg5",
          "dxe4 Nxe4 Nd7 Nf3 Ngf6 Nxf6+",
          "Be7 Bd3 dxe4 Nxe4 Nd7 Nf3",
          "Bb4 e5 c5 a3 Bxc3+ bxc3"
        ],
        "lower": 54
      },
      {
        "move": "e5",
        "frequency": 692,
        "answers": [
          "c5 c3 Nc6 Nf3 Nge7 Bd3",
          "Ne7 c3 c5 Nf3 Nbc6 Bd3",
          "Bd7 Nf3 c5 c3 Nc6 a3",
          "Nh6 c3 c5 Nf3 Nc6 Bd3"
        ],
        "lower": 261
      },
      {
        "move": "exd5",
        "frequency": 536,
        "answers": [
          "exd5 Nf3 Nf6 Bd3 Bd6 h3"
        ],
        "lower": 131
      }
    ],
    "lower": 481
  },
  "french/advance": {
    "start": "e4 e6 d4 d5",
    "total": 1827,
    "branches": [
      {
        "move": "e5",
        "frequency": 692,
        "answers": [
          "c5 c3 Nc6 Nf3 Nge7 Bd3",
          "Ne7 c3 c5 Nf3 Nbc6 Bd3",
          "Bd7 Nf3 c5 c3 Nc6 a3",
          "Nh6 c3 c5 Nf3 Nc6 Bd3"
        ],
        "lower": 261
      },
      {
        "move": "exd5",
        "frequency": 536,
        "answers": [
          "exd5 Nf3 Nf6 Bd3 Bd6 h3"
        ],
        "lower": 131
      },
      {
        "move": "Nc3",
        "frequency": 373,
        "answers": [
          "Nf6 Bg5",
          "dxe4 Nxe4 Nd7 Nf3 Ngf6 Nxf6+",
          "Be7 Bd3 dxe4 Nxe4 Nd7 Nf3",
          "Bb4 e5 c5 a3 Bxc3+ bxc3"
        ],
        "lower": 54
      }
    ],
    "lower": 481
  },
  "french/exchange": {
    "start": "e4 e6 d4 d5",
    "total": 1827,
    "branches": [
      {
        "move": "exd5",
        "frequency": 536,
        "answers": [
          "exd5 Nf3 Nf6 Bd3 Bd6 h3"
        ],
        "lower": 131
      },
      {
        "move": "e5",
        "frequency": 692,
        "answers": [
          "c5 c3 Nc6 Nf3 Nge7 Bd3",
          "Ne7 c3 c5 Nf3 Nbc6 Bd3",
          "Bd7 Nf3 c5 c3 Nc6 a3",
          "Nh6 c3 c5 Nf3 Nc6 Bd3"
        ],
        "lower": 261
      },
      {
        "move": "Nc3",
        "frequency": 373,
        "answers": [
          "Nf6 Bg5",
          "dxe4 Nxe4 Nd7 Nf3 Ngf6 Nxf6+",
          "Be7 Bd3 dxe4 Nxe4 Nd7 Nf3",
          "Bb4 e5 c5 a3 Bxc3+ bxc3"
        ],
        "lower": 54
      }
    ],
    "lower": 481
  },
  "nimzo/rubinstein": {
    "start": "d4 Nf6 c4 e6 Nc3 Bb4",
    "total": 211,
    "branches": [
      {
        "move": "e3",
        "frequency": 34,
        "answers": [
          "d5 a3 Be7 Nf3 b6 Qa4+",
          "c5 Bd3 O-O a3 Bxc3+ bxc3",
          "O-O Bd3 d5 Nf3 Nbd7",
          "b6 Ne2 Ne4 Qc2 Bb7 Ng3"
        ],
        "lower": 2
      },
      {
        "move": "Qc2",
        "frequency": 49,
        "answers": [
          "d5 e3 O-O Bd2 c5 dxc5",
          "c5 dxc5",
          "d6 Nf3 Bxc3+ bxc3 Nbd7 e4",
          "O-O a3 Bxc3+ Qxc3 d5"
        ],
        "lower": 2
      },
      {
        "move": "Bd2",
        "frequency": 26,
        "answers": [
          "O-O e3 d5 Bd3 b6 cxd5",
          "c5 Nf3",
          "d5 e3 O-O Nf3 b6 cxd5",
          "Bxc3 Bxc3 Ne4 Qc2 Nxc3 Qxc3"
        ],
        "lower": 2
      }
    ],
    "lower": 21
  },
  "nimzo/classical_qc2": {
    "start": "d4 Nf6 c4 e6 Nc3 Bb4",
    "total": 211,
    "branches": [
      {
        "move": "Qc2",
        "frequency": 49,
        "answers": [
          "d5 e3 O-O Bd2 c5 dxc5",
          "c5 dxc5",
          "d6 Nf3 Bxc3+ bxc3 Nbd7 e4",
          "O-O a3 Bxc3+ Qxc3 d5"
        ],
        "lower": 2
      },
      {
        "move": "e3",
        "frequency": 34,
        "answers": [
          "d5 a3 Be7 Nf3 b6 Qa4+",
          "c5 Bd3 O-O a3 Bxc3+ bxc3",
          "O-O Bd3 d5 Nf3 Nbd7",
          "b6 Ne2 Ne4 Qc2 Bb7 Ng3"
        ],
        "lower": 2
      },
      {
        "move": "Bd2",
        "frequency": 26,
        "answers": [
          "O-O e3 d5 Bd3 b6 cxd5",
          "c5 Nf3",
          "d5 e3 O-O Nf3 b6 cxd5",
          "Bxc3 Bxc3 Ne4 Qc2 Nxc3 Qxc3"
        ],
        "lower": 2
      }
    ],
    "lower": 21
  },
  "chigorin/main_bg4": {
    "start": "d4 d5 c4 Nc6",
    "total": 118,
    "branches": [
      {
        "move": "Nf3",
        "frequency": 27,
        "answers": [
          "e6 Nc3 Bb4 e3 Nf6 Bd2",
          "Bg4 cxd5",
          "dxc4 d5 Nb8 e4 e6 Bxc4",
          "Nf6 cxd5 Qxd5 Nc3 Qa5 e3"
        ],
        "lower": 11
      },
      {
        "move": "Nc3",
        "frequency": 44,
        "answers": [
          "e5 cxd5",
          "Nf6 Nf3 e6 e3 Bb4 Bd2",
          "e6 e3 g6 Nf3 Nf6 a3",
          "dxc4 Nf3 Nf6 d5 Nb8 e4"
        ],
        "lower": 20
      },
      {
        "move": "cxd5",
        "frequency": 27,
        "answers": [
          "Qxd5 e3 e5 Nc3 Bb4 a3"
        ],
        "lower": 11
      }
    ],
    "lower": 53
  },
  "chigorin/sharp_qxd5": {
    "start": "d4 d5 c4 Nc6",
    "total": 118,
    "branches": [
      {
        "move": "cxd5",
        "frequency": 27,
        "answers": [
          "Qxd5 e3 e5 Nc3 Bb4 a3"
        ],
        "lower": 11
      },
      {
        "move": "Nc3",
        "frequency": 44,
        "answers": [
          "e5 cxd5",
          "Nf6 Nf3 e6 e3 Bb4 Bd2",
          "e6 e3 g6 Nf3 Nf6 a3",
          "dxc4 Nf3 Nf6 d5 Nb8 e4"
        ],
        "lower": 20
      },
      {
        "move": "Nf3",
        "frequency": 27,
        "answers": [
          "e6 Nc3 Bb4 e3 Nf6 Bd2",
          "Bg4 cxd5",
          "dxc4 d5 Nb8 e4 e6 Bxc4",
          "Nf6 cxd5 Qxd5 Nc3 Qa5 e3"
        ],
        "lower": 11
      }
    ],
    "lower": 53
  },
  "scotch/classical": {
    "start": "e4 e5 Nf3 Nc6 d4 exd4 Nxd4",
    "total": 894,
    "branches": [
      {
        "move": "Bc5",
        "frequency": 197,
        "answers": [
          "Nb3 Bb6 Nc3 d6 a4 a6",
          "Nxc6 bxc6 Bd3 d6 O-O Nf6",
          "Be3 Qf6 c3 Nge7 Bb5 Bb6",
          "Nf3 Nf6"
        ],
        "lower": 73
      },
      {
        "move": "Nxd4",
        "frequency": 392,
        "answers": [
          "Qxd4 Qf6 Qc4 Qb6 Be2 Nf6"
        ],
        "lower": 267
      },
      {
        "move": "Nf6",
        "frequency": 110,
        "answers": [
          "Nc3 Bb4 Nxc6 bxc6 Bd3 d5",
          "Nxc6 bxc6 Bd3 d5 e5 Ng4"
        ],
        "lower": 55
      }
    ],
    "lower": 493
  },
  "scotch/schmidt": {
    "start": "e4 e5 Nf3 Nc6 d4 exd4 Nxd4",
    "total": 894,
    "branches": [
      {
        "move": "Nf6",
        "frequency": 110,
        "answers": [
          "Nc3 Bb4 Nxc6 bxc6 Bd3 d5",
          "Nxc6 bxc6 Bd3 d5 e5 Ng4"
        ],
        "lower": 55
      },
      {
        "move": "Nxd4",
        "frequency": 392,
        "answers": [
          "Qxd4 Qf6 Qc4 Qb6 Be2 Nf6"
        ],
        "lower": 267
      },
      {
        "move": "Bc5",
        "frequency": 197,
        "answers": [
          "Nb3 Bb6 Nc3 d6 a4 a6",
          "Nxc6 bxc6 Bd3 d6 O-O Nf6",
          "Be3 Qf6 c3 Nge7 Bb5 Bb6",
          "Nf3 Nf6"
        ],
        "lower": 73
      }
    ],
    "lower": 493
  },
  "pirc/classical": {
    "start": "e4 d6 d4 Nf6 Nc3 g6",
    "total": 218,
    "branches": [
      {
        "move": "Nf3",
        "frequency": 76,
        "answers": [
          "Bg7 Be3 c6 Be2 Ng4 Bd2",
          "c6 Be3 Bg7 Be2 O-O a4",
          "a6 e5",
          "Nc6 h3 Bg7 Bg5 O-O Qd2"
        ],
        "lower": 42
      },
      {
        "move": "Bg5",
        "frequency": 36,
        "answers": [
          "Bg7 Qd2 h6 Be3 Ng4 Bf4",
          "c6 Qd2 Bg7 Bh6 O-O Nf3",
          "h6 Bh4",
          "Nbd7 f4 c6 e5 Nd5 Nxd5"
        ],
        "lower": 15
      },
      {
        "move": "f4",
        "frequency": 21,
        "answers": [
          "Bg7 Nf3 O-O Bd3 c5 dxc5",
          "Nc6 d5 Nb8 e5 Nfd7 h4",
          "c5 dxc5 Nc6 cxd6 exd6 Nf3",
          "a6 Nf3 b5 Bd3 b4 Ne2"
        ],
        "lower": 2
      }
    ],
    "lower": 91
  },
  "pirc/austrian": {
    "start": "e4 d6 d4 Nf6 Nc3 g6",
    "total": 218,
    "branches": [
      {
        "move": "f4",
        "frequency": 21,
        "answers": [
          "Bg7 Nf3 O-O Bd3 c5 dxc5",
          "Nc6 d5 Nb8 e5 Nfd7 h4",
          "c5 dxc5 Nc6 cxd6 exd6 Nf3",
          "a6 Nf3 b5 Bd3 b4 Ne2"
        ],
        "lower": 2
      },
      {
        "move": "Nf3",
        "frequency": 76,
        "answers": [
          "Bg7 Be3 c6 Be2 Ng4 Bd2",
          "c6 Be3 Bg7 Be2 O-O a4",
          "a6 e5",
          "Nc6 h3 Bg7 Bg5 O-O Qd2"
        ],
        "lower": 42
      },
      {
        "move": "Bg5",
        "frequency": 36,
        "answers": [
          "Bg7 Qd2 h6 Be3 Ng4 Bf4",
          "c6 Qd2 Bg7 Bh6 O-O Nf3",
          "h6 Bh4",
          "Nbd7 f4 c6 e5 Nd5 Nxd5"
        ],
        "lower": 15
      }
    ],
    "lower": 91
  }
}
