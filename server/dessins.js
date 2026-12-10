// Mots à dessiner pour Wajin Croquis, rangés par thème (l'hôte coche les thèmes utilisés dans le salon).
// Pour en ajouter : écris le mot entre guillemets dans le bon thème, suivi d'une virgule.
// Pour un nouveau thème : ajoute un bloc "Nom du thème": [ ... ], comme les autres.
const THEMES = {
  "Animaux": [
    "chat", "chien", "girafe", "éléphant", "lion", "serpent", "requin", "dauphin", "pingouin", "tortue",
    "escargot", "araignée", "abeille", "papillon", "poisson", "pieuvre", "crabe", "hibou", "poule", "cochon",
    "vache", "mouton", "cheval", "lapin", "souris", "kangourou", "singe", "crocodile", "zèbre", "chameau",
    "ours", "renard", "loup", "grenouille", "baleine", "méduse", "flamant rose", "licorne", "dragon", "dinosaure"
  ],
  "Nourriture": [
    "pizza", "burger", "frites", "hot-dog", "sushi", "croissant", "baguette", "fromage", "gâteau", "glace",
    "banane", "pomme", "fraise", "ananas", "pastèque", "cerise", "citron", "carotte", "champignon", "œuf",
    "popcorn", "donut", "sucette", "chocolat", "crêpe", "spaghetti", "tacos", "kebab", "sandwich", "biberon",
    "café", "bouteille", "cupcake", "brochette", "poulet rôti", "bonbon", "avocat", "maïs", "noix de coco", "raisin"
  ],
  "Objets": [
    "lunettes", "parapluie", "ciseaux", "clé", "montre", "téléphone", "ordinateur", "télévision", "lampe", "bougie",
    "chaise", "lit", "canapé", "horloge", "miroir", "valise", "sac à dos", "chapeau", "casquette", "chaussure",
    "chaussette", "tee-shirt", "couronne", "guitare", "piano", "tambour", "micro", "casque", "ballon", "trophée",
    "marteau", "tournevis", "ampoule", "cadeau", "enveloppe", "livre", "crayon", "appareil photo", "manette", "dé"
  ],
  "Lieux & nature": [
    "maison", "château", "pyramide", "tour Eiffel", "phare", "pont", "église", "école", "hôpital", "igloo",
    "tente", "île", "plage", "volcan", "montagne", "cascade", "forêt", "désert", "grotte", "rivière",
    "soleil", "lune", "étoile", "nuage", "arc-en-ciel", "éclair", "tornade", "neige", "fleur", "arbre",
    "cactus", "palmier", "ville", "planète", "fusée", "bonhomme de neige", "sapin de Noël", "feu de camp", "puits", "moulin"
  ],
  "Transports & sports": [
    "voiture", "vélo", "moto", "bus", "train", "avion", "hélicoptère", "bateau", "sous-marin", "trottinette",
    "skateboard", "camion", "tracteur", "ambulance", "montgolfière", "parachute", "football", "basket", "tennis", "golf",
    "boxe", "natation", "ski", "surf", "bowling", "karaté", "trampoline", "haltères", "cible", "podium"
  ],
  "Métiers & personnages": [
    "pompier", "policier", "docteur", "cuisinier", "pirate", "astronaute", "clown", "magicien", "sorcière", "fantôme",
    "vampire", "zombie", "robot", "extraterrestre", "momie", "ninja", "chevalier", "roi", "princesse", "père Noël",
    "sirène", "ange", "diable", "squelette", "cow-boy", "plongeur", "peintre", "facteur", "boulanger", "jardinier"
  ],
  "Pop culture": [
    "Pikachu", "Mario", "Sonic", "Pac-Man", "Tetris", "Minecraft", "Spider-Man", "Batman", "Superman", "Hulk",
    "Naruto", "Luffy", "Goku", "Shrek", "Bob l'éponge", "Harry Potter", "Dark Vador", "Mickey", "Olaf", "Stitch",
    "Titanic", "King Kong", "Godzilla", "Les Simpson", "Hello Kitty", "Among Us", "Fortnite", "Messi", "Mbappé", "la Joconde"
  ]
};

const WORDS = [];
for (const [cat, list] of Object.entries(THEMES)) for (const w of list) WORDS.push([w, cat]);

module.exports = WORDS;
module.exports.CATS = Object.keys(THEMES);
