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
  // Thèmes « pop culture » : des noms propres, plus durs à dessiner. Parmi les 3 mots proposés, il y a toujours
  // au moins un mot simple d'un thème classique (si un thème classique est coché).
  "Pop culture": [
    "Titanic", "King Kong", "Godzilla", "Hello Kitty", "la Joconde", "Barbie", "Ken", "Rubik's Cube", "Lego", "Tamagotchi",
    "James Bond", "Indiana Jones", "Rocky", "Terminator", "E.T.", "Jurassic Park", "Les Dents de la mer", "Ghostbusters", "Matrix", "Avatar",
    "Squid Game", "Stranger Things", "La Casa de Papel", "Mercredi", "Game of Thrones", "Breaking Bad", "Les Simpson", "South Park", "Rick et Morty", "Mr Bean",
    "Michael Jackson", "Elvis Presley", "Freddie Mercury", "Daft Punk", "Beyoncé", "Rihanna", "Eminem", "Lady Gaga", "Charlie Chaplin", "Einstein",
    "statue de la Liberté", "Big Ben", "Colisée", "Tour de Pise", "Netflix", "TikTok", "YouTube", "Instagram", "iPhone", "Tesla"
  ],
  "Footballeurs": [
    "Messi", "Ronaldo", "Mbappé", "Neymar", "Haaland", "Benzema", "Griezmann", "Zidane", "Pelé", "Maradona",
    "Ronaldinho", "Henry", "Ibrahimovic", "Modric", "Salah", "Vinicius", "Bellingham", "Lewandowski", "De Bruyne", "Kane",
    "Yamal", "Pedri", "Dembélé", "Giroud", "Pogba", "Kanté", "Hakimi", "Lloris", "Maignan", "Saliba",
    "Tchouaméni", "Camavinga", "Olise", "Doué", "Cherki", "Barcola", "Theo Hernandez", "Koundé", "Upamecano", "Thuram",
    "Ribéry", "Cantona", "Platini", "Beckham", "Buffon", "Casillas", "Neuer", "Courtois", "Iniesta", "Xavi",
    "Puyol", "Ramos", "Pirlo", "Totti", "Kaká", "Drogba", "Eto'o", "Van Dijk", "Rashford"
  ],
  "Personnages de sagas": [
    "Dark Vador", "Yoda", "Luke Skywalker", "Chewbacca", "R2-D2", "C-3PO", "Han Solo", "Princesse Leia", "Mandalorien", "Grogu",
    "Harry Potter", "Hermione", "Ron Weasley", "Dumbledore", "Voldemort", "Hagrid", "Rogue", "Dobby", "Drago Malefoy", "Hedwige",
    "Gandalf", "Frodon", "Gollum", "Legolas", "Aragorn", "Sauron", "Bilbon", "Smaug",
    "Iron Man", "Captain America", "Thor", "Hulk", "Black Panther", "Thanos", "Groot", "Loki", "Spider-Man", "Deadpool", "Wolverine", "Doctor Strange",
    "Batman", "Joker", "Superman", "Wonder Woman", "Catwoman", "Harley Quinn", "Aquaman", "Flash",
    "Jack Sparrow", "Katniss", "Dominic Toretto", "Neo", "John Wick", "Optimus Prime", "Edward Cullen", "Jon Snow", "Daenerys", "Eleven",
    "Buzz l'Éclair", "Woody", "Shrek", "l'Âne", "Le Chat Potté", "Po", "Gru", "un Minion", "Sully", "Bob Razowski"
  ],
  "Mangas & animés": [
    "Naruto", "Sasuke", "Kakashi", "Itachi", "Luffy", "Zoro", "Sanji", "Nami", "Chopper", "Shanks",
    "Goku", "Vegeta", "Piccolo", "Freezer", "Cell", "Boo", "Gohan", "Trunks", "Shenron", "Krilin",
    "Eren", "Livaï", "Mikasa", "Titan colossal", "Tanjiro", "Nezuko", "Zenitsu", "Inosuke", "Gojo", "Sukuna",
    "Itadori", "Light Yagami", "Ryuk", "Gon", "Kirua", "Saitama", "Deku", "All Might", "Bakugo",
    "Totoro", "Chihiro", "Astro Boy", "Sailor Moon", "Ichigo", "Edward Elric", "Asta", "Denji", "Pochita"
  ],
  "Jeux vidéo": [
    "Pikachu", "Salamèche", "Carapuce", "Bulbizarre", "Rondoudou", "Ronflex", "Évoli", "Mewtwo", "Dracaufeu", "Psykokwak",
    "Mario", "Luigi", "Peach", "Bowser", "Yoshi", "Toad", "Donkey Kong", "Wario", "Link", "Zelda",
    "Ganondorf", "Kirby", "Samus", "Sonic", "Tails", "Knuckles", "Pac-Man", "Tetris", "Minecraft", "Creeper",
    "Steve", "Fortnite", "Among Us", "Lara Croft", "Kratos", "Master Chief", "Crash Bandicoot", "Spyro", "Rayman", "Lapins Crétins",
    "Angry Birds", "Flappy Bird", "Space Invaders", "GTA", "Clash Royale", "Roblox", "Fall Guys", "Rocket League", "FIFA", "Mario Kart"
  ],
  "Dessins animés": [
    "Mickey", "Minnie", "Donald", "Dingo", "Pluto", "Simba", "Timon", "Pumbaa", "Scar", "Nemo",
    "Dory", "Olaf", "Elsa", "Stitch", "Aladdin", "le Génie", "Ariel", "Raiponce", "Vaiana", "Mulan",
    "Cendrillon", "Blanche-Neige", "Pinocchio", "Dumbo", "Bambi", "Peter Pan", "Clochette", "Winnie l'Ourson", "Tigrou", "Bourriquet",
    "Flash McQueen", "Martin", "Rémy", "WALL-E", "Bob l'éponge", "Patrick", "Carlo", "Scooby-Doo", "Sammy", "Tom et Jerry",
    "Bugs Bunny", "Titi", "Grosminet", "Bip Bip", "Vil Coyote", "Homer Simpson", "Bart Simpson", "Peppa Pig", "Pat'Patrouille", "Oui-Oui",
    "Astérix", "Obélix", "Idéfix", "Tintin", "Milou", "Lucky Luke", "les Schtroumpfs", "Gargamel", "Garfield", "Snoopy"
  ]
};

const WORDS = [];
for (const [cat, list] of Object.entries(THEMES)) for (const w of list) WORDS.push([w, cat]);

module.exports = WORDS;
module.exports.CATS = Object.keys(THEMES);
// Thèmes « noms propres » : les autres sont les thèmes classiques (mots simples que tout le monde connaît).
module.exports.POP = ["Pop culture", "Footballeurs", "Personnages de sagas", "Mangas & animés", "Jeux vidéo", "Dessins animés"];
