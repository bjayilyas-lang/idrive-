/* Catalogue de référence BCL, relevé le 24/12/2026. Démo / préproduction uniquement. */
(function(root){
  const fleet = [
  {
    "id": "bcl-25",
    "dbId": "2e9ba9f9-6049-5c23-a1cf-a352c81b8244",
    "brand": "Renault",
    "name": "Clio V Esprit Alpine — noir",
    "cat": "Citadine",
    "fuel": "Hybride",
    "gear": "Automatique",
    "price": 79,
    "power": 145,
    "accel": 11.8,
    "speed": 187,
    "seats": 5,
    "deposit": 2000,
    "colorName": "Noir",
    "color": "#202124",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2025-11-0B7A6034-scaled-6735fa.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-25"
  },
  {
    "id": "bcl-26",
    "dbId": "d5eb87d4-d436-5baa-832c-243ab72fe22d",
    "brand": "Cupra",
    "name": "Formentor — gris",
    "cat": "Premium SUV",
    "fuel": "Hybride rechargeable",
    "gear": "Automatique",
    "price": 149,
    "power": 272,
    "accel": 5.7,
    "speed": 225,
    "seats": 5,
    "deposit": 2500,
    "colorName": "Gris",
    "color": "#78818a",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2025-10-0B7A5491-scaled-335207.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-26"
  },
  {
    "id": "bcl-38",
    "dbId": "1000fc5e-7dec-5ab5-aa49-f479bad03c2d",
    "brand": "Audi",
    "name": "A3 Sportback — blanc",
    "cat": "Premium compacte",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 149,
    "power": 170,
    "accel": 5.7,
    "speed": 225,
    "seats": 5,
    "deposit": 2500,
    "colorName": "Blanc",
    "color": "#f4f1ea",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-A3-LOCATION-VOITURE-RENNES-BRETAGNE-1-be42d3.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-38"
  },
  {
    "id": "bcl-41",
    "dbId": "b4aa2964-5874-5c83-b355-bbd8cd1a1d48",
    "brand": "Audi",
    "name": "A1 Sportback — noir",
    "cat": "Citadine",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 109,
    "power": 204,
    "accel": 5.7,
    "speed": 225,
    "seats": 5,
    "deposit": 2500,
    "colorName": "Noir",
    "color": "#202124",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-A1-LOCATION-VOITURE-RENNES-BRETAGNE-1-dbaf50.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-41"
  },
  {
    "id": "bcl-42",
    "dbId": "d744c132-5968-5d01-ab9c-f612476b7ce4",
    "brand": "Mercedes-Benz",
    "name": "Viano — noir",
    "cat": "Monospace",
    "fuel": "Diesel",
    "gear": "À confirmer",
    "price": 299,
    "power": 170,
    "accel": null,
    "speed": null,
    "seats": 8,
    "deposit": 4000,
    "colorName": "Noir",
    "color": "#202124",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-11-MERCEDES-VIANO-LOCATION-VOITURE-RENNES-BRETAGNE-1-d203c2.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-42"
  },
  {
    "id": "bcl-27",
    "dbId": "b980b9bb-eb1d-5319-ab65-38db6d134b6a",
    "brand": "BMW",
    "name": "120 M Sport — noir",
    "cat": "Premium compacte",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 109,
    "power": 170,
    "accel": 7.8,
    "speed": 226,
    "seats": 5,
    "deposit": 2500,
    "colorName": "Noir",
    "color": "#202124",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-06-LOCATION-CITADINE-RENNES-BRETAGNE-BMW-120I-NOIR-4-875ea2.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-27"
  },
  {
    "id": "bcl-28",
    "dbId": "4de8f4f9-15e4-5184-8cfe-e6a84c74d575",
    "brand": "BMW",
    "name": "X1 xDrive30e — gris",
    "cat": "Premium SUV",
    "fuel": "Hybride rechargeable",
    "gear": "Automatique",
    "price": 179,
    "power": 245,
    "accel": 6.8,
    "speed": 220,
    "seats": 5,
    "deposit": 3000,
    "colorName": "Gris",
    "color": "#78818a",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2025-11-0B7A5810-scaled-521ce3.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-28"
  },
  {
    "id": "bcl-29",
    "dbId": "3f494bc9-cde2-5edf-9b21-77c8e0d1c937",
    "brand": "Volkswagen",
    "name": "Polo R-Line — bleu",
    "cat": "Citadine",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 89,
    "power": 110,
    "accel": 10.0,
    "speed": 200,
    "seats": 5,
    "deposit": 2000,
    "colorName": "Bleu",
    "color": "#284e99",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-04-LOCATION%E2%80%94VOITURE-RENNES-STMALO-BRETAGNE-VOLKSWAGEN-POLO-R-LINE-PAS-CHER-FOURNISSEU-c08979.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-29"
  },
  {
    "id": "bcl-30",
    "dbId": "fad8ddb7-0bd4-5021-8ab6-750431da6d93",
    "brand": "BMW",
    "name": "120 M Sport — gris",
    "cat": "Premium compacte",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 109,
    "power": 170,
    "accel": 7.8,
    "speed": 226,
    "seats": 5,
    "deposit": 2500,
    "colorName": "Gris",
    "color": "#78818a",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-06-LOCATION-CITADINE-RENNES-BRETAGNE-BMW-120I-4-1-scaled-c616df.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-30"
  },
  {
    "id": "bcl-32",
    "dbId": "5a7c524c-3a99-59cd-8da0-f90e39294c81",
    "brand": "Mercedes-Benz",
    "name": "Classe C 300 e — noir",
    "cat": "Premium berline",
    "fuel": "Hybride rechargeable",
    "gear": "Automatique",
    "price": 229,
    "power": 313,
    "accel": 6.1,
    "speed": 245,
    "seats": 5,
    "deposit": 4000,
    "colorName": "Noir",
    "color": "#202124",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-01-MERCEDES-BENZ%E2%80%94CLASSE-C-300e-LOCATION-VOITURE-RENNES-SAINT-MALO-NANTES-FORMATION-LO-595e20.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-32"
  },
  {
    "id": "bcl-33",
    "dbId": "790f8885-f780-5a4f-97f7-91b5a3d5c94d",
    "brand": "Buggy",
    "name": "Tout-terrain",
    "cat": "Loisirs",
    "fuel": "À confirmer",
    "gear": "À confirmer",
    "price": 99,
    "power": 230,
    "accel": 3.4,
    "speed": 200,
    "seats": 2,
    "deposit": null,
    "colorName": "À confirmer",
    "color": "#737780",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-05-BUGGY-TEST-DRIVE-BAPTEME-DE-PILOTAGE-LOCATION-RENNES-5-scaled-314921.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-33"
  },
  {
    "id": "bcl-01",
    "dbId": "4d70de42-a2be-52d0-b294-b44ac1991664",
    "brand": "Mercedes-AMG",
    "name": "CLA 45 — bleu nuit",
    "cat": "Sportive",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 249,
    "power": 381,
    "accel": 4.2,
    "speed": 270,
    "seats": 5,
    "deposit": 5000,
    "colorName": "Bleu nuit",
    "color": "#1c3059",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2025-05-LOCATION-VOITURE-RENNES-STMALO-BRETAGNE-CLA45-11-1-e977ee.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-01"
  },
  {
    "id": "bcl-00",
    "dbId": "21d7a9d7-be5d-53e6-a8d3-feab35b2d95e",
    "brand": "Volkswagen",
    "name": "Golf 8 GTI Clubsport 45 — gris",
    "cat": "Sportive",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 249,
    "power": 300,
    "accel": 5.6,
    "speed": 260,
    "seats": 5,
    "deposit": 5000,
    "colorName": "Gris",
    "color": "#78818a",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2025-03-LOCATION-RENNES-GOLF-8-GTI-45--scaled-83a64f.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-00"
  },
  {
    "id": "bcl-02",
    "dbId": "70c24b07-2500-597d-8199-17e439cf688a",
    "brand": "Mercedes-AMG",
    "name": "A 45 — noir",
    "cat": "Sportive",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 249,
    "power": 400,
    "accel": 4.0,
    "speed": 270,
    "seats": 5,
    "deposit": 4000,
    "colorName": "Noir",
    "color": "#202124",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-08-MERCEDES-A45-AMG-LOCATION-VOITURE-RENNES-SAINTMALO-NANTES-BRETAGNE-2-scaled-0b4eb7.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-02"
  },
  {
    "id": "bcl-03",
    "dbId": "95401222-d967-5eee-9081-48253098e183",
    "brand": "Volkswagen",
    "name": "Golf 8 R — noir",
    "cat": "Sportive",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 279,
    "power": 320,
    "accel": 3.7,
    "speed": 260,
    "seats": 5,
    "deposit": 5000,
    "colorName": "Noir",
    "color": "#202124",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2025-07-LOCATION%E2%80%94VOITURE-RENNES-STMALO-BRETAGNE-VOLKSWAGEN-GOLF%E2%80%948R-1-scaled-06b5fd.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-03"
  },
  {
    "id": "bcl-04",
    "dbId": "78e4c682-a0ee-5b49-a665-80f2f3b65f36",
    "brand": "Audi",
    "name": "S6 — noir",
    "cat": "Sportive",
    "fuel": "À confirmer",
    "gear": "Automatique",
    "price": 299,
    "power": 394,
    "accel": 4.9,
    "speed": 250,
    "seats": 5,
    "deposit": 5000,
    "colorName": "Noir",
    "color": "#202124",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-S6-2026-LOCATION-VOITURE-RENNES-10-scaled-24a161.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-04"
  },
  {
    "id": "bcl-05",
    "dbId": "fbc5bd43-4a20-5c1e-a22e-7b6f8d87ce41",
    "brand": "Mercedes-AMG",
    "name": "A 45 S — gris",
    "cat": "Sportive",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 299,
    "power": 421,
    "accel": 3.6,
    "speed": 290,
    "seats": 5,
    "deposit": 5000,
    "colorName": "Gris",
    "color": "#78818a",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-05-LOCATION-VOITURE-RENNES-MERCEDES-A45S-AMG-2025-BRETGNE-FORMATION-AGENCE-DE-LOCATIO-1b5267.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-05"
  },
  {
    "id": "bcl-06",
    "dbId": "1414a872-4101-5342-8329-1d3eff8cf7c7",
    "brand": "Mercedes-AMG",
    "name": "A 45 S — rouge",
    "cat": "Sportive",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 299,
    "power": 421,
    "accel": 3.6,
    "speed": 290,
    "seats": 5,
    "deposit": 5000,
    "colorName": "Rouge",
    "color": "#c62a3a",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-08-AGENCE-DE-LOCATION-VOITURE-DE-SPORT-RENNES-MERCEDES-A45S-AMG-2-scaled-2821d8.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-06"
  },
  {
    "id": "bcl-07",
    "dbId": "dbdc3143-0c70-5e97-a1c5-145b9e46b517",
    "brand": "Audi",
    "name": "RS3 Sportback — bleu",
    "cat": "Sportive",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 299,
    "power": 400,
    "accel": 4.1,
    "speed": 280,
    "seats": 5,
    "deposit": 5000,
    "colorName": "Bleu",
    "color": "#2679c5",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2025-05-LOCATION-RENNES-STMALO-BRETAGNE-AUDI-RS3-1-scaled-aedbef.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-07"
  },
  {
    "id": "bcl-39",
    "dbId": "41f3563a-c1ec-5deb-aac0-2aaef42319a3",
    "brand": "Audi",
    "name": "RS3 Sportback — noir",
    "cat": "Sportive",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 299,
    "power": 400,
    "accel": 4.1,
    "speed": 280,
    "seats": 5,
    "deposit": 5000,
    "colorName": "Noir",
    "color": "#202124",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS3-NOIRE-LOCATION-VOITURE-RENNES-BRETAGNE-1-8342da.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-39"
  },
  {
    "id": "bcl-09",
    "dbId": "c2ed6d02-752d-540e-aa1b-0210e2a4e6fd",
    "brand": "Audi",
    "name": "RS Q3 Sportback — blanc",
    "cat": "SUV sportif",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 349,
    "power": 400,
    "accel": 4.5,
    "speed": 280,
    "seats": 5,
    "deposit": 6000,
    "colorName": "Blanc",
    "color": "#f4f1ea",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-RSQ3-LOCATION-VOITURE-BRETAGNE-FOURNISSEUR-AGENCE-DE-LOCATION-RENNES-9-scaled-92d129.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-09"
  },
  {
    "id": "bcl-10",
    "dbId": "7a4ae26c-48cd-56d7-877e-e085b895f9ce",
    "brand": "Audi",
    "name": "RS Q3 Sportback — gris nardo",
    "cat": "SUV sportif",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 349,
    "power": 400,
    "accel": 4.5,
    "speed": 280,
    "seats": 5,
    "deposit": 6000,
    "colorName": "Gris Nardo",
    "color": "#868b90",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-RSQ3-GRIS-NARDO-AGENCE-LOCATION-VOITURE-RENNES-FORMATION-FOURNISSEUR-CONCIERG-c2e4f0.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-10"
  },
  {
    "id": "bcl-11",
    "dbId": "f30d3326-b9df-5695-9397-a4e7b23838be",
    "brand": "Audi",
    "name": "RS3 Sportback 2024 — gris",
    "cat": "Sportive",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 349,
    "power": 400,
    "accel": 3.8,
    "speed": 250,
    "seats": 5,
    "deposit": 6000,
    "colorName": "Gris",
    "color": "#78818a",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-08-0B7A9946-scaled-375d47.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-11"
  },
  {
    "id": "bcl-40",
    "dbId": "fb8b6f59-f82e-5722-8231-3d5dd5c4882e",
    "brand": "Audi",
    "name": "RS3 Sportback — blanc",
    "cat": "Sportive",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 379,
    "power": 400,
    "accel": 3.8,
    "speed": 250,
    "seats": 5,
    "deposit": 6000,
    "colorName": "Blanc",
    "color": "#f4f1ea",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS3-BLANCHE-LOCATION-VOITURE-RENNES-BRETAGNE-1-8dacf1.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-40"
  },
  {
    "id": "bcl-14",
    "dbId": "e3baa466-9432-5c36-9647-3b93abb21d67",
    "brand": "BMW",
    "name": "M3 Compétition — gris",
    "cat": "Sportive",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 399,
    "power": 540,
    "accel": 3.2,
    "speed": 320,
    "seats": 4,
    "deposit": 8000,
    "colorName": "Gris",
    "color": "#78818a",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2025-11-BMW-M3-COMPETITION-LOCATION-VOITURE-SPORTIVE-RENNES-SAINTMALO-BRETAGNE-2-scaled-e961c0.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-14"
  },
  {
    "id": "bcl-16",
    "dbId": "ac609b69-058a-5f5f-917e-09ab82ad4927",
    "brand": "Mercedes-AMG",
    "name": "C 63 S Coupé — blanc",
    "cat": "Sportive",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 399,
    "power": 510,
    "accel": 4.0,
    "speed": 290,
    "seats": 5,
    "deposit": 8000,
    "colorName": "Blanc",
    "color": "#f4f1ea",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-02-0B7A9000-scaled-96b7d6.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-16"
  },
  {
    "id": "bcl-12",
    "dbId": "5f4e0e8f-721b-5f2e-b058-8a9c4efc9b34",
    "brand": "Porsche",
    "name": "Macan — noir",
    "cat": "SUV sportif",
    "fuel": "À confirmer",
    "gear": "Automatique",
    "price": 379,
    "power": 365,
    "accel": 3.8,
    "speed": 250,
    "seats": 5,
    "deposit": 6000,
    "colorName": "Noir",
    "color": "#202124",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2025-09-0B7A3028-1-scaled-d083aa.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-12"
  },
  {
    "id": "bcl-13",
    "dbId": "ce267fc1-abff-51b7-93aa-9a7ccc8c2dbc",
    "brand": "BMW",
    "name": "M2 Compétition — blanc",
    "cat": "Sportive",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 399,
    "power": 510,
    "accel": 3.8,
    "speed": 300,
    "seats": 4,
    "deposit": 8000,
    "colorName": "Blanc",
    "color": "#f4f1ea",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-08-BMW-M2-COMPETITION-LOCATION-VOITURE-FOURNISSEUR-VOITURE-SPORT-FORMATION-AGENCE-DE--eb3f99.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-13"
  },
  {
    "id": "bcl-15",
    "dbId": "2b19cbf4-a54b-5231-ba02-a444ac18d3c6",
    "brand": "BMW",
    "name": "M4 Compétition — noir",
    "cat": "Sportive",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 399,
    "power": 510,
    "accel": 3.2,
    "speed": 320,
    "seats": 4,
    "deposit": 8000,
    "colorName": "Noir",
    "color": "#202124",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2025-02-BMW-M4-LOCATION-RENNES2-scaled-a8a36d.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-15"
  },
  {
    "id": "bcl-18",
    "dbId": "391b17d6-10f3-5116-99e2-730d5200f2db",
    "brand": "Mercedes-AMG",
    "name": "GLC 63 S Coupé — noir",
    "cat": "SUV sportif",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 399,
    "power": 510,
    "accel": 3.8,
    "speed": 280,
    "seats": 5,
    "deposit": 8000,
    "colorName": "Noir",
    "color": "#202124",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-02-MERCEDES-BENZ-C63S-LOCATION-RENNES-SAINT-MALO-VOITURES-MARIAGES-9-scaled-ec8ff9.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-18"
  },
  {
    "id": "bcl-17",
    "dbId": "5082293c-ae2d-51a8-91d3-4d32761b5083",
    "brand": "Land Rover",
    "name": "Range Rover Sport SVR — bleu",
    "cat": "SUV sportif",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 499,
    "power": 575,
    "accel": 4.5,
    "speed": 283,
    "seats": 5,
    "deposit": 8000,
    "colorName": "Bleu",
    "color": "#284e99",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-08-RANGE-ROVER-SVR-LOCATION-VOITURE-PARIS-RENNES-BRETAGNE-1-scaled-000816.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-17"
  },
  {
    "id": "bcl-19",
    "dbId": "987c8613-fb18-5de1-9359-dc64ff2128c1",
    "brand": "Audi",
    "name": "RS6 Avant — gris mat",
    "cat": "Sportive",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 499,
    "power": 630,
    "accel": 3.2,
    "speed": 320,
    "seats": 5,
    "deposit": 10000,
    "colorName": "Gris mat",
    "color": "#78818a",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2024-07-AUDI-RS6-LOCATION-RENNES-1-75c5fb.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-19"
  },
  {
    "id": "bcl-20",
    "dbId": "56db2679-9f4e-5506-89f3-f92a9c46e503",
    "brand": "Audi",
    "name": "RS Q8 — noir",
    "cat": "SUV sportif",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 699,
    "power": 640,
    "accel": 3.6,
    "speed": 305,
    "seats": 5,
    "deposit": 10000,
    "colorName": "Noir",
    "color": "#202124",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-04-AUDI-RSQ8-LOCATION-VOITURE-RENNES-SAINT-MALO-NANTES-PAS-CHER-FOURNISSEUR-1-scaled-dff56d.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-20"
  },
  {
    "id": "bcl-21",
    "dbId": "9f7933be-8a33-59eb-9887-22548da5153a",
    "brand": "Audi",
    "name": "RS7 Sportback — gris",
    "cat": "Sportive",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 699,
    "power": 630,
    "accel": 3.4,
    "speed": 310,
    "seats": 5,
    "deposit": 10000,
    "colorName": "Gris",
    "color": "#78818a",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2025-12-0B7A6812-3-2-scaled-744089.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-21"
  },
  {
    "id": "bcl-37",
    "dbId": "fd8df316-8e5b-54b3-9a6a-a480c6c4911e",
    "brand": "Audi",
    "name": "RS5 Avant 2026 — noir mat",
    "cat": "Sportive",
    "fuel": "Hybride rechargeable",
    "gear": "Automatique",
    "price": 699,
    "power": 639,
    "accel": null,
    "speed": null,
    "seats": 5,
    "deposit": 10000,
    "colorName": "Noir mat",
    "color": "#202124",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS5-2026-LOCATION-VOITURE-RENNES-BRETAGNE-1-413065.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-37"
  },
  {
    "id": "bcl-22",
    "dbId": "0b528d42-af58-56bb-9099-0bc330488d05",
    "brand": "Mercedes-AMG",
    "name": "Classe G 63 — noir mat",
    "cat": "SUV sportif",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 799,
    "power": 585,
    "accel": 3.5,
    "speed": 280,
    "seats": 5,
    "deposit": 12000,
    "colorName": "Noir mat",
    "color": "#202124",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2025-01-MERCDESBENZ-CLASSEG63AMG-LOCATION-VOITURE-BRETAGNE-RENNES-1-scaled-bac768.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-22"
  },
  {
    "id": "bcl-24",
    "dbId": "70dde34c-4633-5330-9288-31c92c001de9",
    "brand": "Mercedes-Benz",
    "name": "Classe G Brabus — noir",
    "cat": "Événement",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 249,
    "power": 585,
    "accel": 3.5,
    "speed": 280,
    "seats": 5,
    "deposit": null,
    "colorName": "Noir",
    "color": "#202124",
    "city": "Rennes",
    "available": false,
    "onRequest": true,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2024-07-MERCEDES-BENZ-G63-LOCATION-BRETAGNE-RENNES-1-f7f9d8.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-24"
  },
  {
    "id": "bcl-35",
    "dbId": "2d4a278d-ae01-5009-aea5-db4c538b691a",
    "brand": "Lamborghini",
    "name": "Huracán — blanc",
    "cat": "Supercar",
    "fuel": "Essence",
    "gear": "Automatique",
    "price": 1399,
    "power": 610,
    "accel": 3.2,
    "speed": 325,
    "seats": 2,
    "deposit": 15000,
    "colorName": "Blanc",
    "color": "#f4f1ea",
    "city": "Rennes",
    "available": true,
    "onRequest": false,
    "imageUrl": "https://breizhcarlocation.fr/assets/img/2026-04-LOCATION-HURACAN-LAMBORGHINI-RENNES-BRETAGNE-VOITURES-DE-SPORT-1-scaled-f89088.webp",
    "sourceUrl": "https://breizhcarlocation.fr/v-35"
  }
];

  // Photos de galerie des mêmes fiches de référence, relevées le 25/12/2026.
  // Photographies des galeries originales relevées le 25/12/2026. Aucune image générée.
  const galleries = {
  "10": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-RSQ3-GRIS-NARDO-AGENCE-LOCATION-VOITURE-RENNES-FORMATION-FOURNISSEUR-CONCIERG-7977bf.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-RSQ3-GRIS-NARDO-AGENCE-LOCATION-VOITURE-RENNES-FORMATION-FOURNISSEUR-CONCIERG-3e88de.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-RSQ3-GRIS-NARDO-AGENCE-LOCATION-VOITURE-RENNES-FORMATION-FOURNISSEUR-CONCIERG-e81387.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-RSQ3-GRIS-NARDO-AGENCE-LOCATION-VOITURE-RENNES-FORMATION-FOURNISSEUR-CONCIERG-594654.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-RSQ3-GRIS-NARDO-AGENCE-LOCATION-VOITURE-RENNES-FORMATION-FOURNISSEUR-CONCIERG-138f97.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-RSQ3-GRIS-NARDO-AGENCE-LOCATION-VOITURE-RENNES-FORMATION-FOURNISSEUR-CONCIERG-f8ac91.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-RSQ3-GRIS-NARDO-AGENCE-LOCATION-VOITURE-RENNES-FORMATION-FOURNISSEUR-CONCIERG-0a19fa.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    }
  ],
  "11": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-0B7A0019-scaled-0a4633.webp",
      "kind": "exterior",
      "label": "Trois-quarts avant",
      "view": "front-quarter"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-0B7A9909-scaled-134564.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-0B7A9973-scaled-fecefd.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-0B7A9986-scaled-b3b4f4.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-0B7A9996-scaled-843d74.webp",
      "kind": "exterior",
      "label": "Trois-quarts avant",
      "view": "front-quarter"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-0B7A9921-scaled-5f4669.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-0B7A9933-scaled-a1d8d0.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    }
  ],
  "12": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-09-0B7A3031-1-scaled-972308.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-09-0B7A3046-1-e1f021.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-09-0B7A3081-1-scaled-7e7c3e.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-09-0B7A3025-1-scaled-9e9114.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-09-0B7A2987-1-scaled-1a7205.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-09-0B7A2996-1-scaled-497f08.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-09-0B7A3116-1-scaled-1e420a.webp",
      "kind": "interior",
      "label": "Sièges"
    }
  ],
  "13": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-BMW-M2-COMPETITION-LOCATION-VOITURE-FOURNISSEUR-VOITURE-SPORT-FORMATION-AGENCE-DE--00777c.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-BMW-M2-COMPETITION-LOCATION-VOITURE-FOURNISSEUR-VOITURE-SPORT-FORMATION-AGENCE-DE--b3b87a.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-BMW-M2-COMPETITION-LOCATION-VOITURE-FOURNISSEUR-VOITURE-SPORT-FORMATION-AGENCE-DE--d135f6.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-BMW-M2-COMPETITION-LOCATION-VOITURE-FOURNISSEUR-VOITURE-SPORT-FORMATION-AGENCE-DE--06a267.webp",
      "kind": "exterior",
      "label": "Trois-quarts avant",
      "view": "front-quarter"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-BMW-M2-COMPETITION-LOCATION-VOITURE-FOURNISSEUR-VOITURE-SPORT-FORMATION-AGENCE-DE--61ff2c.webp",
      "kind": "exterior",
      "label": "Trois-quarts avant",
      "view": "front-quarter"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-BMW-M2-COMPETITION-LOCATION-VOITURE-FOURNISSEUR-VOITURE-SPORT-FORMATION-AGENCE-DE--bb8c79.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-BMW-M2-COMPETITION-LOCATION-VOITURE-FOURNISSEUR-VOITURE-SPORT-FORMATION-AGENCE-DE--d0220a.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    }
  ],
  "14": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-BMW-M3-COMPETITION-LOCATION-VOITURE-SPORTIVE-RENNES-SAINTMALO-BRETAGNE-3-scaled-531769.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-BMW-M3-COMPETITION-LOCATION-VOITURE-SPORTIVE-RENNES-SAINTMALO-BRETAGNE-7-scaled-8e73ca.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-BMW-M3-COMPETITION-LOCATION-VOITURE-SPORTIVE-RENNES-SAINTMALO-BRETAGNE-5-1-scaled-10bfe6.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-BMW-M3-COMPETITION-LOCATION-VOITURE-SPORTIVE-RENNES-SAINTMALO-BRETAGNE-8-scaled-752389.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-BMW-M3-COMPETITION-LOCATION-VOITURE-SPORTIVE-RENNES-SAINTMALO-BRETAGNE-4-scaled-706595.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-BMW-M3-COMPETITION-LOCATION-VOITURE-SPORTIVE-RENNES-SAINTMALO-BRETAGNE-1-scaled-78fb90.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    }
  ],
  "15": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-02-BMW-M4-LOCATION-RENNES5-scaled-e0c312.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-02-BMW-M4-LOCATION-RENNES9-scaled-6c84af.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-02-BMW-M4-LOCATION-RENNES10-scaled-bc0608.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-02-BMW-M4-LOCATION-RENNES4-scaled-4574b0.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-02-BMW-M4-LOCATION-RENNES3-scaled-78e13c.webp",
      "kind": "exterior",
      "label": "Trois-quarts avant",
      "view": "front-quarter"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-02-BMW-M4-LOCATION-RENNES6-scaled-d83872.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    }
  ],
  "16": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-02-0B7A8962-scaled-a292dd.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-02-0B7A9089-1-scaled-9e9754.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-02-0B7A9016-scaled-0cae31.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-02-0B7A8982-1-scaled-f24477.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-02-0B7A8983-scaled-e8e8ed.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-02-0B7A9021-1-scaled-332c9a.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-02-0B7A9026-scaled-d45f52.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    }
  ],
  "17": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-RANGE-ROVER-SVR-LOCATION-VOITURE-PARIS-RENNES-BRETAGNE-2-scaled-79e782.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-RANGE-ROVER-SVR-LOCATION-VOITURE-PARIS-RENNES-BRETAGNE-8-scaled-74ae75.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-RANGE-ROVER-SVR-LOCATION-VOITURE-PARIS-RENNES-BRETAGNE-5-scaled-067827.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-RANGE-ROVER-SVR-LOCATION-VOITURE-PARIS-RENNES-BRETAGNE-4-scaled-6f6bab.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-RANGE-ROVER-SVR-LOCATION-VOITURE-PARIS-RENNES-BRETAGNE-3-scaled-472dc8.webp",
      "kind": "exterior",
      "label": "Trois-quarts avant",
      "view": "front-quarter"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-RANGE-ROVER-SVR-LOCATION-VOITURE-PARIS-RENNES-BRETAGNE-6-scaled-a134fa.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-RANGE-ROVER-SVR-LOCATION-VOITURE-PARIS-RENNES-BRETAGNE-7-scaled-e3f6b5.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    }
  ],
  "18": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-02-MERCEDES-BENZ-C63S-LOCATION-RENNES-SAINT-MALO-VOITURES-MARIAGES-1-scaled-dd890e.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-02-MERCEDES-BENZ-C63S-LOCATION-RENNES-SAINT-MALO-VOITURES-MARIAGES-10-scaled-476c36.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-02-MERCEDES-BENZ-C63S-LOCATION-RENNES-SAINT-MALO-VOITURES-MARIAGES-7-scaled-033238.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-02-MERCEDES-BENZ-C63S-LOCATION-RENNES-SAINT-MALO-VOITURES-MARIAGES-5-scaled-480bf7.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-02-MERCEDES-BENZ-C63S-LOCATION-RENNES-SAINT-MALO-VOITURES-MARIAGES-4-scaled-05540e.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-02-MERCEDES-BENZ-C63S-LOCATION-RENNES-SAINT-MALO-VOITURES-MARIAGES-3-scaled-35edb7.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-02-MERCEDES-BENZ-C63S-LOCATION-RENNES-SAINT-MALO-VOITURES-MARIAGES-8-scaled-695fc0.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    }
  ],
  "19": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2024-07-AUDI-RS6-LOCATION-RENNES-4-3def88.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2024-07-AUDI-RS6-LOCATION-RENNES-5-4cd8fa.webp",
      "kind": "exterior",
      "label": "Arrière de face",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2024-07-AUDI-RS6-LOCATION-RENNES-7-79c574.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2024-07-AUDI-RS6-LOCATION-RENNES-2-1-be51af.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2024-07-AUDI-RS6-LOCATION-RENNES-3-2621bf.webp",
      "kind": "detail",
      "label": "Gros plan avant gauche"
    }
  ],
  "20": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-04-AUDI-RSQ8-LOCATION-VOITURE-RENNES-SAINT-MALO-NANTES-PAS-CHER-FOURNISSEUR-2-scaled-fae9e0.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-04-AUDI-RSQ8-LOCATION-VOITURE-RENNES-SAINT-MALO-NANTES-PAS-CHER-FOURNISSEUR-8-scaled-09bc19.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-04-AUDI-RSQ8-LOCATION-VOITURE-RENNES-SAINT-MALO-NANTES-PAS-CHER-FOURNISSEUR-3-scaled-e1f4bd.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-04-AUDI-RSQ8-LOCATION-VOITURE-RENNES-SAINT-MALO-NANTES-PAS-CHER-FOURNISSEUR-4-scaled-44704b.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-04-AUDI-RSQ8-LOCATION-VOITURE-RENNES-SAINT-MALO-NANTES-PAS-CHER-FOURNISSEUR-6-scaled-4cbeaa.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-08-AUDI-RSQ8-LOCATION-VOITURE-RENNES-SAINT-MALO-NANTES-11-scaled-d7b783.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-04-AUDI-RSQ8-LOCATION-VOITURE-RENNES-SAINT-MALO-NANTES-PAS-CHER-FOURNISSEUR-7-scaled-ce5d04.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    }
  ],
  "21": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-12-0B7A6822-3-scaled-b378fa.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-12-0B7A6865-3-scaled-483d92.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-12-0B7A6994-scaled-022fb0.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-12-0B7A6817-3-scaled-90b6bd.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-12-0B7A6844-3-scaled-b91900.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-12-0B7A6884-3-scaled-c5fc35.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-12-0B7A7017-scaled-ad7a5e.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    }
  ],
  "22": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-01-MERCDESBENZ-CLASSEG63AMG-LOCATION-VOITURE-BRETAGNE-RENNES-2-scaled-80c8d8.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-01-MERCDESBENZ-CLASSEG63AMG-LOCATION-VOITURE-BRETAGNE-RENNES-7-scaled-a8bb6a.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-01-MERCDESBENZ-CLASSEG63AMG-LOCATION-VOITURE-BRETAGNE-RENNES-5-scaled-86891a.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-01-MERCDESBENZ-CLASSEG63AMG-LOCATION-VOITURE-BRETAGNE-RENNES-4-scaled-e14d63.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-01-MERCDESBENZ-CLASSEG63AMG-LOCATION-VOITURE-BRETAGNE-RENNES-3-scaled-a5d738.webp",
      "kind": "exterior",
      "label": "Trois-quarts avant",
      "view": "front-quarter"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-01-MERCDESBENZ-CLASSEG63AMG-LOCATION-VOITURE-BRETAGNE-RENNES-8-1-scaled-0fa045.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    }
  ],
  "24": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2024-07-MERCEDES-BENZ-G63-LOCATION-BRETAGNE-RENNES-a12c65.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2024-07-MERCEDES-BENZ-G63-LOCATION-BRETAGNE-RENNES-3-0fc2cd.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2024-07-MERCEDES-BENZ-G63-LOCATION-BRETAGNE-RENNES-2-25576c.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2024-07-MERCEDES-BENZ-G63-LOCATION-BRETAGNE-RENNES-4-7b7e31.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2024-07-MERCEDES-BENZ-G63-LOCATION-BRETAGNE-RENNES-5-887a34.webp",
      "kind": "interior",
      "label": "Sièges"
    }
  ],
  "25": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-0B7A6035-scaled-c9728c.webp",
      "kind": "exterior",
      "label": "Trois-quarts avant",
      "view": "front-quarter"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-0B7A6090-scaled-6879e7.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-0B7A6080-scaled-cff2b0.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-0B7A6030-scaled-632de9.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-0B7A6002-scaled-7e938f.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-0B7A6086-scaled-89737a.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-0B7A6088-scaled-615f24.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    }
  ],
  "26": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-10-0B7A5446-scaled-ec2848.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-10-0B7A5567-scaled-99ff51.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-10-0B7A5512-scaled-2af375.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-10-0B7A5453-scaled-282b02.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-10-0B7A5454-scaled-916435.webp",
      "kind": "exterior",
      "label": "Vue de profil",
      "view": "profile"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-10-0B7A5522-scaled-5c1238.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-10-0B7A5529-scaled-ea95bb.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    }
  ],
  "27": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-06-LOCATION-CITADINE-RENNES-BRETAGNE-BMW-120I-NOIR-1-dd401f.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-06-LOCATION-CITADINE-RENNES-BRETAGNE-BMW-120I-NOIR-5-a06877.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-06-LOCATION-CITADINE-RENNES-BRETAGNE-BMW-120I-NOIR-3-ce5729.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-06-LOCATION-CITADINE-RENNES-BRETAGNE-BMW-120I-NOIR-2-d9ce70.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-06-LOCATION-CITADINE-RENNES-BRETAGNE-BMW-120I-NOIR-6-8fa99c.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-06-LOCATION-CITADINE-RENNES-BRETAGNE-BMW-120I-NOIR-7-0c6897.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    }
  ],
  "28": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-0B7A5779-scaled-f459b9.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-0B7A5862-scaled-e25590.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-0B7A5892-scaled-e7a591.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-0B7A5907-scaled-2c9abd.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-0B7A5886-scaled-b5acbb.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-0B7A5895-scaled-e5815d.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-11-0B7A5842-scaled-f047f1.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    }
  ],
  "29": [],
  "30": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-06-LOCATION-CITADINE-RENNES-BRETAGNE-BMW-120I-1-2-scaled-fb7d71.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-06-LOCATION-CITADINE-RENNES-BRETAGNE-BMW-120I-5-1-scaled-6e5683.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-06-LOCATION-CITADINE-RENNES-BRETAGNE-BMW-120I-3-scaled-9aa10e.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-06-LOCATION-CITADINE-RENNES-BRETAGNE-BMW-120I-2-1-scaled-206a0f.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-06-LOCATION-CITADINE-RENNES-BRETAGNE-BMW-120I-6-1-scaled-06e034.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-06-LOCATION-CITADINE-RENNES-BRETAGNE-BMW-120I-7-1-scaled-86f436.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    }
  ],
  "32": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-01-MERCEDES-BENZ%E2%80%94CLASSE-C-300e-LOCATION-VOITURE-RENNES-SAINT-MALO-NANTES-FORMATION-LO-c7e582.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-01-MERCEDES-BENZ%E2%80%94CLASSE-C-300e-LOCATION-VOITURE-RENNES-SAINT-MALO-NANTES-FORMATION-LO-ea4c6a.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-01-MERCEDES-BENZ%E2%80%94CLASSE-C-300e-LOCATION-VOITURE-RENNES-SAINT-MALO-NANTES-FORMATION-LO-035832.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-01-MERCEDES-BENZ%E2%80%94CLASSE-C-300e-LOCATION-VOITURE-RENNES-SAINT-MALO-NANTES-FORMATION-LO-e89779.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-01-MERCEDES-BENZ%E2%80%94CLASSE-C-300e-LOCATION-VOITURE-RENNES-SAINT-MALO-NANTES-FORMATION-LO-c3a5b1.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-01-MERCEDES-BENZ%E2%80%94CLASSE-C-300e-LOCATION-VOITURE-RENNES-SAINT-MALO-NANTES-FORMATION-LO-19736f.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-01-MERCEDES-BENZ%E2%80%94CLASSE-C-300e-LOCATION-VOITURE-RENNES-SAINT-MALO-NANTES-FORMATION-LO-52643a.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    }
  ],
  "33": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-05-BUGGY-TEST-DRIVE-BAPTEME-DE-PILOTAGE-LOCATION-RENNES-1-scaled-39e6b8.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-05-BUGGY-TEST-DRIVE-BAPTEME-DE-PILOTAGE-LOCATION-RENNES-2-scaled-9a9261.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-05-BUGGY-TEST-DRIVE-BAPTEME-DE-PILOTAGE-LOCATION-RENNES-3-1-scaled-0e09ff.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    }
  ],
  "35": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-04-LOCATION-HURACAN-LAMBORGHINI-RENNES-BRETAGNE-VOITURES-DE-SPORT-3-scaled-d8b4ba.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-04-LOCATION-HURACAN-LAMBORGHINI-RENNES-BRETAGNE-VOITURES-DE-SPORT-4-scaled-d44836.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-04-LOCATION-HURACAN-LAMBORGHINI-RENNES-BRETAGNE-VOITURES-DE-SPORT-5-scaled-142a35.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-04-LOCATION-HURACAN-LAMBORGHINI-RENNES-BRETAGNE-VOITURES-DE-SPORT-2-scaled-50632f.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-04-LOCATION-HURACAN-LAMBORGHINI-RENNES-BRETAGNE-VOITURES-DE-SPORT-7-scaled-6e57f9.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-04-LOCATION-HURACAN-LAMBORGHINI-RENNES-BRETAGNE-VOITURES-DE-SPORT-6-scaled-b5fac6.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-04-0B7A7438-scaled-e68cdc.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    }
  ],
  "37": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS5-2026-LOCATION-VOITURE-RENNES-BRETAGNE-2-323e54.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS5-2026-LOCATION-VOITURE-RENNES-BRETAGNE-5-27f7fe.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS5-2026-LOCATION-VOITURE-RENNES-BRETAGNE-3-6021bd.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS5-2026-LOCATION-VOITURE-RENNES-BRETAGNE-4-bbfb64.webp",
      "kind": "detail",
      "label": "Échappement"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS5-2026-LOCATION-VOITURE-RENNES-BRETAGNE-6-b6be29.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    }
  ],
  "38": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-A3-LOCATION-VOITURE-RENNES-BRETAGNE-2-40d6aa.webp",
      "kind": "exterior",
      "label": "Trois-quarts avant",
      "view": "front-quarter"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-A3-LOCATION-VOITURE-RENNES-BRETAGNE-5-bd9c1e.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-A3-LOCATION-VOITURE-RENNES-BRETAGNE-4-75f8b3.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-A3-LOCATION-VOITURE-RENNES-BRETAGNE-3-3ef9fc.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    }
  ],
  "39": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS3-NOIRE-LOCATION-VOITURE-RENNES-BRETAGNE-2-e86699.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS3-NOIRE-LOCATION-VOITURE-RENNES-BRETAGNE-3-38689e.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS3-NOIRE-LOCATION-VOITURE-RENNES-BRETAGNE-5-91aded.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS3-NOIRE-LOCATION-VOITURE-RENNES-BRETAGNE-4-a3cc0b.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS3-NOIRE-LOCATION-VOITURE-RENNES-BRETAGNE-6-e424a0.webp",
      "kind": "interior",
      "label": "Sièges"
    }
  ],
  "40": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS3-BLANCHE-LOCATION-VOITURE-RENNES-BRETAGNE-2-8c374e.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS3-BLANCHE-LOCATION-VOITURE-RENNES-BRETAGNE-3-fde6be.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS3-BLANCHE-LOCATION-VOITURE-RENNES-BRETAGNE-5-571063.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS3-BLANCHE-LOCATION-VOITURE-RENNES-BRETAGNE-4-0d8d7f.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-RS3-BLANCHE-LOCATION-VOITURE-RENNES-BRETAGNE-6-8f2fa5.webp",
      "kind": "interior",
      "label": "Sièges"
    }
  ],
  "41": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-A1-LOCATION-VOITURE-RENNES-BRETAGNE-2-d48d2c.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-A1-LOCATION-VOITURE-RENNES-BRETAGNE-3-d4fdbc.webp",
      "kind": "exterior",
      "label": "Trois-quarts arrière",
      "view": "rear-quarter"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-A1-LOCATION-VOITURE-RENNES-BRETAGNE-4-c6bcd8.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-AUDI-A1-LOCATION-VOITURE-RENNES-BRETAGNE-5-e573d1.webp",
      "kind": "interior",
      "label": "Sièges"
    }
  ],
  "42": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-MERCEDES-VIANO-LOCATION-VOITURE-RENNES-BRETAGNE-2-3be339.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-MERCEDES-VIANO-LOCATION-VOITURE-RENNES-BRETAGNE-4-61ba27.webp",
      "kind": "exterior",
      "label": "Trois-quarts arrière",
      "view": "rear-quarter"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-MERCEDES-VIANO-LOCATION-VOITURE-RENNES-BRETAGNE-5-c08420.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-MERCEDES-VIANO-LOCATION-VOITURE-RENNES-BRETAGNE-6-cdb158.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-11-MERCEDES-VIANO-LOCATION-VOITURE-RENNES-BRETAGNE-3-b5fbf6.webp",
      "kind": "exterior",
      "label": "Vue de profil",
      "view": "profile"
    }
  ],
  "00": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-03-LOCATION-RENNES-GOLF-8-GTI-45-1-scaled-346313.webp",
      "kind": "exterior",
      "label": "Trois-quarts avant",
      "view": "front-quarter"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-03-LOCATION-RENNES-GOLF-8-GTI-45-9-scaled-4f91ff.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-03-LOCATION-GOLF-8-GTI-45-8-scaled-8f0463.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-03-LOCATION-RENNES-GOLF-8-GTI-45-2-scaled-58d3ac.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-03-LOCATION-RENNES-GOLF8GTI-45-scaled-f1a000.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-03-LOCATION-RENNES-GOLF-GTI-45-7-scaled-3705d5.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-03-LOCATION-RENNES-GOLF-8GTI-45-scaled-15b2d5.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    }
  ],
  "01": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-05-LOCATION-VOITURE-RENNES-STMALO-BRETAGNE-CLA45-3-c16d55.webp",
      "kind": "exterior",
      "label": "Trois-quarts avant",
      "view": "front-quarter"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-05-LOCATION-VOITURE-RENNES-STMALO-BRETAGNE-CLA45-4-d19415.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-05-LOCATION-VOITURE-RENNES-STMALO-BRETAGNE-CLA45-8-scaled-57b49f.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-05-LOCATION-VOITURE-RENNES-STMALO-BRETAGNE-CLA45-7-scaled-337a92.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-05-LOCATION-VOITURE-RENNES-STMALO-BRETAGNE-CLA45-5-d6db22.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-05-LOCATION-VOITURE-RENNES-STMALO-BRETAGNE-CLA45-10-scaled-9b73ce.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    }
  ],
  "02": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-MERCEDES-A45-AMG-LOCATION-VOITURE-RENNES-SAINTMALO-NANTES-BRETAGNE-1-scaled-130f38.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-MERCEDES-A45-AMG-LOCATION-VOITURE-RENNES-SAINTMALO-NANTES-BRETAGNE-6-scaled-4498c3.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-MERCEDES-A45-AMG-LOCATION-VOITURE-RENNES-SAINTMALO-NANTES-BRETAGNE-4-scaled-5308d0.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-0B7A9328-scaled-0b01a8.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-MERCEDES-A45-AMG-LOCATION-VOITURE-RENNES-SAINTMALO-NANTES-BRETAGNE-3-scaled-e07b25.webp",
      "kind": "exterior",
      "label": "Trois-quarts avant",
      "view": "front-quarter"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-MERCEDES-A45-AMG-LOCATION-VOITURE-RENNES-SAINTMALO-NANTES-BRETAGNE-5-scaled-71b430.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-MERCEDES-A45-AMG-LOCATION-VOITURE-RENNES-SAINTMALO-NANTES-BRETAGNE-9-scaled-e61c3e.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    }
  ],
  "03": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-07-LOCATION%E2%80%94VOITURE-RENNES-STMALO-BRETAGNE-VOLKSWAGEN-GOLF%E2%80%948R-4-scaled-1cd085.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-07-LOCATION%E2%80%94VOITURE-RENNES-STMALO-BRETAGNE-VOLKSWAGEN-GOLF%E2%80%948R-5-scaled-0010ed.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-07-LOCATION%E2%80%94VOITURE-RENNES-STMALO-BRETAGNE-VOLKSWAGEN-GOLF%E2%80%948R-10-scaled-9f79a0.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-07-LOCATION%E2%80%94VOITURE-RENNES-STMALO-BRETAGNE-VOLKSWAGEN-GOLF%E2%80%948R-3-scaled-c2f523.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-07-LOCATION%E2%80%94VOITURE-RENNES-STMALO-BRETAGNE-VOLKSWAGEN-GOLF%E2%80%948R-7-scaled-0f2803.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-07-LOCATION%E2%80%94VOITURE-RENNES-STMALO-BRETAGNE-VOLKSWAGEN-GOLF%E2%80%948R-9-scaled-45f9b3.webp",
      "kind": "detail",
      "label": "Échappement"
    }
  ],
  "04": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-S6-2026-LOCATION-VOITURE-RENNES-9-scaled-f37473.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-S6-2026-LOCATION-VOITURE-RENNES-7-scaled-0d71bb.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-S6-2026-LOCATION-VOITURE-RENNES-3-scaled-1535ed.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-S6-2026-LOCATION-VOITURE-RENNES-1-scaled-7ce2af.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-S6-2026-LOCATION-VOITURE-RENNES-2-scaled-9cdd7e.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-S6-2026-LOCATION-VOITURE-RENNES-4-scaled-7ce56d.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-S6-2026-LOCATION-VOITURE-RENNES-6-scaled-51f4e3.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    }
  ],
  "05": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-05-LOCATION-VOITURE-RENNES-MERCEDES-A45S-AMG-2025-BRETGNE-FORMATION-AGENCE-DE-LOCATIO-989136.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-05-LOCATION-VOITURE-RENNES-MERCEDES-A45S-AMG-2025-BRETGNE-FORMATION-AGENCE-DE-LOCATIO-7c68e1.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-05-LOCATION-VOITURE-RENNES-MERCEDES-A45S-AMG-2025-BRETGNE-FORMATION-AGENCE-DE-LOCATIO-5f6519.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-05-LOCATION-VOITURE-RENNES-MERCEDES-A45S-AMG-2025-BRETGNE-FORMATION-AGENCE-DE-LOCATIO-0f4896.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-05-LOCATION-VOITURE-RENNES-MERCEDES-A45S-AMG-2025-BRETGNE-FORMATION-AGENCE-DE-LOCATIO-335e95.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-05-LOCATION-VOITURE-RENNES-MERCEDES-A45S-AMG-2025-BRETGNE-FORMATION-AGENCE-DE-LOCATIO-25c647.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-05-LOCATION-VOITURE-RENNES-MERCEDES-A45S-AMG-2025-BRETGNE-FORMATION-AGENCE-DE-LOCATIO-2e0220.webp",
      "kind": "interior",
      "label": "Sièges"
    }
  ],
  "06": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-AGENCE-DE-LOCATION-VOITURE-DE-SPORT-RENNES-MERCEDES-A45S-AMG-1-scaled-f12f49.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-AGENCE-DE-LOCATION-VOITURE-DE-SPORT-RENNES-MERCEDES-A45S-AMG-9-scaled-d5521c.webp",
      "kind": "exterior",
      "label": "Vue arrière",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-AGENCE-DE-LOCATION-VOITURE-DE-SPORT-RENNES-MERCEDES-A45S-AMG-4-scaled-5a97f0.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-AGENCE-DE-LOCATION-VOITURE-DE-SPORT-RENNES-MERCEDES-A45S-AMG-3-scaled-7ad274.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-AGENCE-DE-LOCATION-VOITURE-DE-SPORT-RENNES-MERCEDES-A45S-AMG-7-scaled-4de11e.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-AGENCE-DE-LOCATION-VOITURE-DE-SPORT-RENNES-MERCEDES-A45S-AMG-6-scaled-1b19d7.webp",
      "kind": "exterior",
      "label": "Vue de profil",
      "view": "profile"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-08-AGENCE-DE-LOCATION-VOITURE-DE-SPORT-RENNES-MERCEDES-A45S-AMG-5-scaled-7ee5ff.webp",
      "kind": "interior",
      "label": "Sièges"
    }
  ],
  "07": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-05-LOCATION-RENNES-STMALO-BRETAGNE-AUDI-RS3-4-scaled-a9d3e4.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-05-LOCATION-RENNES-STMALO-BRETAGNE-AUDI-RS3-8-scaled-113e8b.webp",
      "kind": "exterior",
      "label": "Trois-quarts arrière gauche",
      "view": "rear-left"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-05-LOCATION-RENNES-STMALO-BRETAGNE-AUDI-RS3-10-scaled-ce4ee1.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-05-LOCATION-RENNES-STMALO-BRETAGNE-AUDI-RS3-3-scaled-4efe90.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-05-LOCATION-RENNES-STMALO-BRETAGNE-AUDI-RS3-2-scaled-14db49.webp",
      "kind": "detail",
      "label": "Gros plan avant droit"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-05-LOCATION-RENNES-STMALO-BRETAGNE-AUDI-RS3-6-scaled-57b90f.webp",
      "kind": "exterior",
      "label": "Arrière de face",
      "view": "rear"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2025-05-LOCATION-RENNES-STMALO-BRETAGNE-AUDI-RS3-5-scaled-00ada1.webp",
      "kind": "detail",
      "label": "Détail de carrosserie"
    }
  ],
  "09": [
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-RSQ3-LOCATION-VOITURE-BRETAGNE-FOURNISSEUR-AGENCE-DE-LOCATION-RENNES-3-scaled-2e1a2f.webp",
      "kind": "exterior",
      "label": "Trois-quarts avant",
      "view": "front-quarter"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-RSQ3-LOCATION-VOITURE-BRETAGNE-FOURNISSEUR-AGENCE-DE-LOCATION-RENNES-2-scaled-76908d.webp",
      "kind": "interior",
      "label": "Sièges"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-RSQ3-LOCATION-VOITURE-BRETAGNE-FOURNISSEUR-AGENCE-DE-LOCATION-RENNES-7-scaled-765f1a.webp",
      "kind": "detail",
      "label": "Jante"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-RSQ3-LOCATION-VOITURE-BRETAGNE-FOURNISSEUR-AGENCE-DE-LOCATION-RENNES-4-scaled-80ff7f.webp",
      "kind": "exterior",
      "label": "Vue de face",
      "view": "front"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-RSQ3-LOCATION-VOITURE-BRETAGNE-FOURNISSEUR-AGENCE-DE-LOCATION-RENNES-8-scaled-821a65.webp",
      "kind": "exterior",
      "label": "Vue de profil",
      "view": "profile"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-RSQ3-LOCATION-VOITURE-BRETAGNE-FOURNISSEUR-AGENCE-DE-LOCATION-RENNES-1-scaled-ce3b21.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    },
    {
      "src": "https://breizhcarlocation.fr/assets/img/2026-07-AUDI-RSQ3-LOCATION-VOITURE-BRETAGNE-FOURNISSEUR-AGENCE-DE-LOCATION-RENNES-6-scaled-0cf9a0.webp",
      "kind": "interior",
      "label": "Poste de conduite"
    }
  ]
};
  const mainViews = {
  "10": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "11": {
    "label": "Vue arrière",
    "view": "rear"
  },
  "12": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "13": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "14": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "15": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "16": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "17": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "18": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "19": {
    "label": "Trois-quarts avant gauche",
    "view": "front-left"
  },
  "20": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "21": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "22": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "24": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "25": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "26": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "27": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "28": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "29": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "30": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "32": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "33": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "35": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "37": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "38": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "39": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "40": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "41": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "42": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "00": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "01": {
    "label": "Vue de face",
    "view": "front"
  },
  "02": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "03": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "04": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "05": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "06": {
    "label": "Trois-quarts avant",
    "view": "front-quarter"
  },
  "07": {
    "label": "Trois-quarts avant droit",
    "view": "front-right"
  },
  "09": {
    "label": "Vue arrière",
    "view": "rear"
  }
};
  for(const car of fleet){car.gallery=galleries[car.id.slice(4)]||[];car.mainView=mainViews[car.id.slice(4)];}
  if(typeof module==="object" && module.exports) module.exports=fleet;
  else root.DriveFleet=fleet;
})(typeof globalThis!=="undefined"?globalThis:this);
