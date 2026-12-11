// Contenus de Wajin Méninges : toutes les épreuves sont écrites pour le site (niveau abordable).
// Les images sont des émojis Twemoji (licence CC-BY 4.0), copiés dans public/emoji/ (voir LISEZMOI.txt).
// Pour ajouter une épreuve : ajoute une ligne dans la bonne liste, puis lance `node server/meninges-emoji.js`
// pour copier les images manquantes.

// Énigmes et charades : [question (lignes séparées par |), réponse, autres réponses acceptées, indice, charade ?]
const ENIGMES = [
  ["Plus j'ai de gardiens, moins je suis gardé.|Qui suis-je ?", "un secret", ["secret"], "On te demande de ne pas le répéter."],
  ["Je suis plein de trous, et pourtant je retiens l'eau.|Qui suis-je ?", "une éponge", ["eponge"], "On me trouve près de l'évier."],
  ["Je monte et je descends sans jamais bouger.|Qui suis-je ?", "un escalier", ["escalier", "escaliers", "les escaliers"], "J'ai des marches."],
  ["Plus je sèche, plus je suis mouillée.|Qui suis-je ?", "une serviette", ["serviette", "serviette de bain"], "On m'utilise en sortant de la douche."],
  ["J'ai des aiguilles mais je ne couds jamais.|Qui suis-je ?", "une horloge", ["horloge", "montre", "pendule", "reveil", "une montre", "une pendule"], "Je donne l'heure."],
  ["J'ai des dents mais je ne mords jamais.|Qui suis-je ?", "un peigne", ["peigne"], "Je passe dans tes cheveux."],
  ["Je suis toujours devant toi, mais tu ne peux jamais me voir.|Qui suis-je ?", "l'avenir", ["avenir", "futur", "le futur", "demain", "lendemain"], "Personne ne me connaît à l'avance."],
  ["Je commence la nuit et je finis le matin.|Qui suis-je ?", "la lettre N", ["n", "lettre n", "la lettre n", "le n"], "Regarde bien comment s'écrivent les mots."],
  ["Je suis à toi, mais les autres m'utilisent bien plus que toi.|Qui suis-je ?", "ton prénom", ["prenom", "ton prenom", "nom", "ton nom", "mon prenom", "mon nom"], "On m'appelle pour t'appeler."],
  ["J'ai une tête et une queue, mais pas de corps.|Qui suis-je ?", "une pièce de monnaie", ["piece", "une piece", "piece de monnaie"], "Pile ou…"],
  ["Je parle toutes les langues sans en avoir appris aucune.|Qui suis-je ?", "l'écho", ["echo", "un echo", "l'echo"], "Crie fort dans la montagne."],
  ["Plus il y en a, moins on voit.|Qui suis-je ?", "l'obscurité", ["obscurite", "le noir", "noir", "la nuit", "nuit", "brouillard", "le brouillard", "tenebres", "fumee"], "Éteins la lumière."],
  ["Je cours sans jambes, j'ai un lit mais je ne dors jamais.|Qui suis-je ?", "une rivière", ["riviere", "fleuve", "un fleuve", "ruisseau", "un ruisseau"], "Je finis dans la mer."],
  ["Je remplis une pièce entière sans prendre aucune place.|Qui suis-je ?", "la lumière", ["lumiere", "une lumiere"], "Appuie sur l'interrupteur."],
  ["On doit me casser avant de pouvoir m'utiliser.|Qui suis-je ?", "un œuf", ["oeuf", "un oeuf", "les oeufs", "oeufs"], "Pense à l'omelette."],
  ["J'ai des villes sans maisons, des forêts sans arbres et des mers sans eau.|Qui suis-je ?", "une carte", ["carte", "carte geographique", "une carte geographique", "plan", "un plan"], "On me déplie avant de partir en voyage."],
  ["Plus on m'enlève de terre, plus je deviens grand.|Qui suis-je ?", "un trou", ["trou"], "Prends une pelle."],
  ["J'ai un cou, mais pas de tête.|Qui suis-je ?", "une bouteille", ["bouteille"], "On me ferme avec un bouchon."],
  ["Je fais le tour de la maison sans jamais bouger.|Qui suis-je ?", "un mur", ["mur", "les murs", "cloture", "une cloture", "haie", "une haie", "gouttiere"], "Je protège le jardin."],
  ["Je suis plus léger qu'une plume, mais même le plus fort ne peut pas me retenir plus de quelques minutes.|Qui suis-je ?", "le souffle", ["souffle", "respiration", "la respiration", "air", "l'air"], "Inspire…"],
  ["Mon premier ronronne sur le canapé.|Mon second recouvre tout ton corps.|Mon tout se porte sur la tête.", "chapeau", ["un chapeau"], "On le soulève pour dire bonjour.", 1],
  ["Mon premier ronronne sur le canapé.|Mon second est le contraire de tard.|Mon tout est la maison d'un roi.", "château", ["chateau", "un chateau"], "Il a des tours et un pont-levis.", 1],
  ["Mon premier est un rongeur à longue queue.|Mon second est le contraire de tard.|Mon tout ramasse les feuilles mortes.", "râteau", ["rateau", "un rateau"], "C'est un outil de jardin.", 1],
  ["Mon premier est le contraire de haut.|Mon second est le contraire de tard.|Mon tout flotte sur l'eau.", "bateau", ["un bateau"], "Il a parfois une voile.", 1],
  ["Mon premier se boit chaud, avec ou sans sucre.|Mon second est la place du feu dans la cheminée.|Mon tout a une scène et des rideaux rouges.", "théâtre", ["theatre", "le theatre", "un theatre"], "On y applaudit les comédiens.", 1],
  ["Mon premier brille sur les bijoux.|Mon second a des ailes et une auréole.|Mon tout est un fruit.", "orange", ["une orange"], "On en fait du jus le matin.", 1],
  ["Mon premier est le contraire de froid.|Mon second s'entend avec les oreilles.|Mon tout se met aux pieds à la maison.", "chausson", ["chaussons", "un chausson", "les chaussons"], "On le met avant de se coucher, pas dehors.", 1],
  ["Mon premier est la deuxième note de la gamme.|Mon second est le contraire du sommeil.|Mon tout sonne le matin.", "réveil", ["reveil", "un reveil", "le reveil"], "Il a souvent un bouton « encore 5 minutes ».", 1],
  ["Mon premier est le contraire de dur.|Mon second est à toi.|Mon tout fait « bêêê ».", "mouton", ["un mouton"], "On compte ses copains pour s'endormir.", 1],
  ["Mon premier vit dans la terre et sert d'appât aux pêcheurs.|Mon second est le son des cloches à un enterrement.|Mon tout rend la route glissante en hiver.", "verglas", ["le verglas"], "C'est de la glace très fine.", 1],
  ["Mon premier relie la tête au corps.|Mon second est le contraire de tard.|Mon tout coupe la viande.", "couteau", ["un couteau"], "On le pose à droite de l'assiette.", 1],
  ["Mon premier se fait en marchant.|Mon second est un bois exotique pour les meubles de jardin.|Mon tout est un gros fruit rouge plein de pépins.", "pastèque", ["pasteque", "une pasteque"], "Sa peau est verte.", 1],
  ["Mon premier sort du pis de la vache.|Mon second remplace « toi » quand on tutoie.|Mon tout se mange en salade.", "laitue", ["une laitue", "la laitue"], "C'est une salade verte.", 1],
  ["Mon premier est une céréale blanche.|Mon second est la 4ᵉ lettre de l'alphabet.|Mon troisième coule du robinet.|Mon tout se tire devant la fenêtre.", "rideau", ["rideaux", "un rideau", "les rideaux"], "Il cache la lumière du jour.", 1],
];

// Logique (questions à 4 choix) : [question, ligne mise en avant, choix, index de la bonne réponse, explication]
const LOGIQUE = [
  ["Quel nombre vient ensuite ?", "2 · 4 · 8 · 16 · ?", ["24", "30", "32", "64"], 2, "Chaque nombre est le double du précédent."],
  ["Quel nombre vient ensuite ?", "1 · 1 · 2 · 3 · 5 · 8 · ?", ["11", "12", "13", "16"], 2, "Chaque nombre est la somme des deux précédents."],
  ["Quel nombre vient ensuite ?", "2 · 3 · 5 · 9 · 17 · ?", ["25", "31", "33", "34"], 2, "On double et on enlève 1 à chaque fois."],
  ["Quel nombre vient ensuite ?", "1 · 4 · 9 · 16 · 25 · ?", ["30", "35", "36", "49"], 2, "Ce sont les carrés : 1×1, 2×2, 3×3…"],
  ["Quel nombre vient ensuite ?", "1 · 3 · 6 · 10 · 15 · ?", ["20", "21", "24", "25"], 1, "On ajoute 2, puis 3, puis 4, puis 5, puis 6."],
  ["Quel nombre vient ensuite ?", "2 · 6 · 12 · 20 · 30 · ?", ["36", "40", "42", "44"], 2, "On ajoute 4, 6, 8, 10, puis 12."],
  ["Quel nombre vient ensuite ?", "8 · 6 · 9 · 5 · 10 · 4 · ?", ["3", "6", "11", "12"], 2, "Deux suites mélangées : 8, 9, 10, 11 et 6, 5, 4."],
  ["Quelle lettre vient ensuite ?", "A · C · E · G · ?", ["H", "I", "J", "K"], 1, "On saute une lettre à chaque fois."],
  ["Quelle lettre vient ensuite ?", "Z · X · V · T · ?", ["S", "R", "Q", "U"], 1, "L'alphabet à l'envers, une lettre sur deux."],
  ["Quelle lettre vient ensuite ?", "J · F · M · A · M · J · ?", ["A", "J", "S", "O"], 1, "Les initiales des mois : juillet."],
  ["Quel mot vient ensuite ?", "Lundi · Mercredi · Vendredi · ?", ["Samedi", "Dimanche", "Mardi", "Jeudi"], 1, "Un jour sur deux."],
  ["Si 3 chats attrapent 3 souris en 3 minutes, combien de chats faut-il pour attraper 100 souris en 100 minutes ?", "", ["3", "33", "100", "300"], 0, "Chaque chat attrape une souris en 3 minutes : 3 chats suffisent."],
  ["Un nénuphar double de taille chaque jour. Il couvre tout l'étang en 30 jours. En combien de jours en couvre-t-il la moitié ?", "", ["15 jours", "20 jours", "28 jours", "29 jours"], 3, "La veille, il était deux fois plus petit : 29 jours."],
  ["Une batte et une balle coûtent 1,10 € en tout. La batte coûte 1 € de plus que la balle. Combien coûte la balle ?", "", ["10 centimes", "5 centimes", "1 €", "15 centimes"], 1, "Balle 0,05 € + batte 1,05 € = 1,10 €."],
  ["Le père de Marie a cinq filles : Nana, Néné, Nini, Nono… Comment s'appelle la cinquième ?", "", ["Nunu", "Nina", "Marie", "Nana"], 2, "C'est le père de Marie !"],
  ["Combien de mois ont 28 jours ?", "", ["1", "2", "6", "12"], 3, "Tous les mois ont au moins 28 jours."],
  ["Dans une course, tu dépasses le 2ᵉ. Tu es maintenant…", "", ["1ᵉʳ", "2ᵉ", "3ᵉ", "Dernier"], 1, "Tu prends sa place : 2ᵉ."],
  ["Quel nombre remplace le point d'interrogation ?", "7 → 49 · 5 → 25 · 9 → ?", ["18", "72", "81", "90"], 2, "On multiplie le nombre par lui-même : 9 × 9."],
  ["Un escargot grimpe un mur de 10 m : 3 m le jour, mais il glisse de 2 m la nuit. Combien de jours pour arriver en haut ?", "", ["7", "8", "9", "10"], 1, "Le 8ᵉ jour, il part de 7 m et monte à 10 m."],
  ["Quel nombre vient ensuite ?", "3 · 9 · 27 · ?", ["36", "54", "81", "90"], 2, "On multiplie par 3."],
  ["Quel nombre vient ensuite ?", "100 · 90 · 81 · 73 · ?", ["64", "65", "66", "68"], 2, "On enlève 10, puis 9, puis 8, puis 7."],
  ["Quelle forme complète la suite ?", "▲ ■ ● ▲ ■ ● ▲ ■ ?", ["▲", "■", "●", "◆"], 2, "Le motif triangle, carré, rond se répète."],
  ["Quel nombre est l'intrus ?", "2 · 4 · 7 · 8 · 10", ["2", "4", "7", "10"], 2, "Tous les autres sont pairs."],
  ["Un fermier a 17 moutons. Tous sauf 9 s'enfuient. Combien lui en reste-t-il ?", "", ["0", "8", "9", "17"], 2, "« Tous sauf 9 » : il en reste 9."],
];

// 4 images, 1 mot : [mot, 4 émojis, explication]
const IMAGES = [
  ["PILE", ["🔋", "🪙", "📚", "🕛"], "Une pile électrique, pile ou face, une pile de livres, midi pile."],
  ["BOUCHON", ["🍾", "🚗", "🎣", "🍷"], "Le bouchon de champagne, les bouchons sur la route, le bouchon de pêche, le bouchon de la bouteille de vin."],
  ["FEUILLE", ["🍁", "📄", "✂️", "🥬"], "Une feuille d'arbre, de papier, pierre-feuille-ciseaux, une feuille de salade."],
  ["TOUR", ["🗼", "🏰", "🔄", "🚴"], "La tour Eiffel, la tour du château, faire un tour, le Tour de France."],
  ["GLACE", ["🍦", "🪞", "🧊", "🏒"], "Une glace à la vanille, la glace (miroir), un glaçon, le hockey sur glace."],
  ["CARTE", ["🗺️", "🃏", "💳", "🍽️"], "Une carte routière, une carte à jouer, la carte bancaire, la carte du restaurant."],
  ["NOTE", ["🎵", "📝", "💯", "🧾"], "Une note de musique, prendre des notes, une bonne note, la note (l'addition)."],
  ["VOL", ["✈️", "🦅", "🦹", "💰"], "Un vol en avion, le vol de l'aigle, un voleur, un vol d'argent."],
  ["POMME", ["🍎", "🥔", "🚿", "🌲"], "Une pomme, une pomme de terre, la pomme de douche, une pomme de pin."],
  ["PIQUE", ["♠️", "🦔", "🌵", "🍢"], "L'as de pique, le hérisson pique, le cactus pique, une brochette sur une pique."],
  ["ETOILE", ["⭐", "🌠", "🎬", "👨‍🍳"], "Une étoile, une étoile filante, une star de cinéma, un chef étoilé."],
  ["CANARD", ["🦆", "📰", "🛁", "☕"], "Un canard, un canard (journal), le canard de bain, un sucre trempé dans le café."],
  ["PECHE", ["🍑", "🎣", "💪", "🐟"], "Une pêche, la pêche à la ligne, avoir la pêche, la pêche au poisson."],
  ["AVOCAT", ["🥑", "⚖️", "🧑‍⚖️", "🥗"], "Un avocat (fruit), un avocat au tribunal, la justice, une salade d'avocat."],
  ["SOURIS", ["🐭", "🖱️", "🧀", "🐈"], "Une souris, la souris de l'ordinateur, le fromage, le chat qui la chasse."],
  ["ROBE", ["👗", "🐴", "⚖️", "🍷"], "Une robe, la robe d'un cheval, la robe d'avocat, la robe d'un vin."],
  ["MINE", ["✏️", "⛏️", "💣", "😊"], "La mine du crayon, une mine de charbon, une mine explosive, avoir bonne mine."],
  ["PAPILLON", ["🦋", "🎀", "🏊", "🌸"], "Un papillon, un nœud papillon, la nage papillon, le papillon butine les fleurs."],
  ["AIGUILLE", ["🪡", "🌲", "🕐", "💉"], "Une aiguille à coudre, une aiguille de pin, l'aiguille d'une horloge, une piqûre."],
  ["COEUR", ["❤️", "🫀", "♥️", "🥬"], "Un cœur, l'organe, le cœur des cartes, un cœur de laitue."],
  ["RAYON", ["☀️", "🚲", "🛒", "📏"], "Un rayon de soleil, les rayons de la roue, le rayon du supermarché, le rayon d'un cercle."],
  ["MANCHE", ["👕", "🔨", "🎾", "🌊"], "La manche du tee-shirt, le manche du marteau, une manche au tennis, la Manche (la mer)."],
];

// Émoji-film : [titre, autres réponses acceptées, émojis (4), catégorie]
const FILMS = [
  ["Titanic", [], ["🚢", "🧊", "💔", "🎻"], "Film"],
  ["Le Roi Lion", ["roi lion"], ["🦁", "👑", "🐗", "🌅"], "Dessin animé"],
  ["Harry Potter", ["harry"], ["⚡", "👓", "🧙", "🦉"], "Film"],
  ["La Reine des neiges", ["reine des neiges", "frozen"], ["❄️", "👸", "⛄", "🏰"], "Dessin animé"],
  ["Jurassic Park", ["jurassic world"], ["🦖", "🏝️", "🚙", "🧬"], "Film"],
  ["Le Monde de Nemo", ["nemo", "monde de nemo"], ["🐠", "🔍", "🌊", "🐢"], "Dessin animé"],
  ["Star Wars", ["la guerre des etoiles", "guerre des etoiles"], ["⭐", "⚔️", "🌌", "🤖"], "Film"],
  ["Les Dents de la mer", ["dents de la mer", "jaws"], ["🦈", "🌊", "🏊", "😱"], "Film"],
  ["Ratatouille", [], ["🐀", "👨‍🍳", "🍲", "🗼"], "Dessin animé"],
  ["Shrek", [], ["🟢", "👹", "🫏", "👸"], "Dessin animé"],
  ["Spider-Man", ["spiderman", "spider man", "l'homme araignee"], ["🕷️", "🕸️", "🏙️", "🦸"], "Film"],
  ["Toy Story", [], ["🤠", "🚀", "🧸", "👦"], "Dessin animé"],
  ["Cendrillon", ["cinderella"], ["👸", "👠", "🎃", "🕛"], "Dessin animé"],
  ["Le Seigneur des anneaux", ["seigneur des anneaux"], ["💍", "🌋", "🧙", "🗡️"], "Film"],
  ["Pirates des Caraïbes", ["pirates des caraibes", "pirate des caraibes"], ["🏴‍☠️", "🚢", "🦜", "💀"], "Film"],
  ["La Casa de papel", ["casa de papel", "la casa del papel"], ["🎭", "🔴", "💸", "🏦"], "Série"],
  ["Stranger Things", [], ["🚲", "🔦", "👾", "🧇"], "Série"],
  ["Les Simpson", ["simpson", "les simpsons", "simpsons"], ["🟡", "🍩", "📺", "👨‍👩‍👧‍👦"], "Série"],
  ["Pokémon", ["pokemon"], ["⚡", "🐭", "🔴", "⚪"], "Dessin animé"],
  ["Bob l'éponge", ["bob leponge", "bob l'eponge", "bob"], ["🧽", "🍍", "🌊", "⭐"], "Dessin animé"],
  ["Astérix et Obélix", ["asterix", "asterix et obelix", "obelix"], ["🐗", "💪", "🥛", "🏛️"], "Film"],
  ["La Belle et la Bête", ["la belle et la bete", "belle et la bete"], ["🌹", "👸", "🫖", "🏰"], "Dessin animé"],
  ["Retour vers le futur", ["retour vers le futur"], ["🚗", "⚡", "⏰", "🔙"], "Film"],
  ["Le Petit Prince", ["petit prince"], ["👦", "🌹", "🦊", "🪐"], "Film"],
  ["Squid Game", [], ["🦑", "🎮", "🔺", "💰"], "Série"],
  ["Super Mario", ["mario", "super mario bros"], ["🍄", "👨", "🔧", "🐢"], "Jeu vidéo"],
  ["Aladdin", ["aladin"], ["🧞", "🪔", "🐒", "🕌"], "Dessin animé"],
  ["Moi, moche et méchant", ["moi moche et mechant", "les minions", "minions"], ["🍌", "🟡", "👓", "🦹"], "Dessin animé"],
  ["Le Livre de la jungle", ["livre de la jungle"], ["🐻", "🐍", "🐯", "👦"], "Dessin animé"],
];

// Le bon ordre : [consigne, 4 cartes [émoji, texte, valeur, valeur affichée] du plus petit au plus grand]
const ORDRE = [
  ["Range du plus ancien au plus récent.", [["🗽", "Inauguration de la statue de la Liberté", 1886, "1886"], ["🎸", "Premier album des Beatles", 1963, "1963"], ["🚀", "Premier pas sur la Lune", 1969, "1969"], ["📱", "Sortie du premier iPhone", 2007, "2007"]]],
  ["Range du plus ancien au plus récent.", [["🏜️", "Construction des pyramides de Gizeh", -2560, "vers −2560"], ["🏛️", "Chute de l'Empire romain d'Occident", 476, "476"], ["⛵", "Christophe Colomb arrive en Amérique", 1492, "1492"], ["🇫🇷", "Prise de la Bastille", 1789, "1789"]]],
  ["Range du plus léger au plus lourd.", [["🐦", "Colibri", 0.003, "3 g"], ["🦔", "Hérisson", 1, "1 kg"], ["🐺", "Loup", 40, "40 kg"], ["🐻", "Ours brun", 300, "300 kg"]]],
  ["Range de la plus petite à la plus grande planète.", [["🔴", "Mercure", 4879, "4 879 km"], ["🟠", "Mars", 6779, "6 779 km"], ["🌍", "Terre", 12742, "12 742 km"], ["🪐", "Jupiter", 139820, "139 820 km"]]],
  ["Range de la plus proche à la plus éloignée du Soleil.", [["🟡", "Vénus", 2, "2ᵉ planète"], ["🌍", "Terre", 3, "3ᵉ planète"], ["🪐", "Saturne", 6, "6ᵉ planète"], ["🔵", "Neptune", 8, "8ᵉ planète"]]],
  ["Range du pays le moins peuplé au plus peuplé.", [["🇧🇪", "Belgique", 11.8, "12 millions"], ["🇨🇦", "Canada", 40, "40 millions"], ["🇫🇷", "France", 68, "68 millions"], ["🇧🇷", "Brésil", 212, "212 millions"]]],
  ["Range du fleuve le plus court au plus long.", [["🗼", "La Seine", 777, "777 km"], ["🏰", "La Loire", 1006, "1 006 km"], ["🎻", "Le Danube", 2850, "2 850 km"], ["🐊", "Le Nil", 6650, "6 650 km"]]],
  ["Range du plus bas au plus haut.", [["🗼", "Tour Eiffel", 330, "330 m"], ["🏙️", "Empire State Building", 443, "443 m"], ["🏗️", "Burj Khalifa", 828, "828 m"], ["🏔️", "Mont Blanc", 4805, "4 805 m"]]],
  ["Range de l'invention la plus ancienne à la plus récente.", [["📜", "Imprimerie de Gutenberg", 1450, "vers 1450"], ["🚂", "Locomotive à vapeur", 1804, "1804"], ["☎️", "Téléphone", 1876, "1876"], ["📺", "Télévision", 1926, "1926"]]],
  ["Range du film le plus ancien au plus récent.", [["🍎", "Blanche-Neige et les Sept Nains", 1937, "1937"], ["⭐", "Star Wars", 1977, "1977"], ["🚢", "Titanic", 1997, "1997"], ["❄️", "La Reine des neiges", 2013, "2013"]]],
  ["Range de la console la plus ancienne à la plus récente.", [["🎮", "Game Boy", 1989, "1989"], ["💿", "PlayStation", 1994, "1994"], ["🎳", "Wii", 2006, "2006"], ["🕹️", "Nintendo Switch", 2017, "2017"]]],
  ["Range du plus ancien au plus récent.", [["⚽", "Première Coupe du monde de football", 1930, "1930"], ["🏆", "La France championne du monde", 1998, "1998"], ["🐼", "Jeux olympiques de Pékin", 2008, "2008"], ["🗼", "Jeux olympiques de Paris", 2024, "2024"]]],
  ["Range du moins de pattes au plus de pattes.", [["🐍", "Serpent", 0, "0"], ["🐔", "Poule", 2, "2"], ["🐕", "Chien", 4, "4"], ["🕷️", "Araignée", 8, "8"]]],
  ["Range du plus froid au plus chaud.", [["🧊", "Un congélateur", -18, "−18 °C"], ["❄️", "L'eau qui gèle", 0, "0 °C"], ["🧍", "Le corps humain", 37, "37 °C"], ["♨️", "L'eau qui bout", 100, "100 °C"]]],
  ["Range du plus lent au plus rapide.", [["🐌", "Escargot", 0.05, "0,05 km/h"], ["🏃", "Le sprinteur le plus rapide", 44, "44 km/h"], ["🐆", "Guépard", 110, "110 km/h"], ["🚄", "TGV", 320, "320 km/h"]]],
  ["Range du plus petit au plus grand nombre.", [["♟️", "Cases d'un échiquier", 64, "64"], ["🎹", "Touches d'un piano", 88, "88"], ["🦴", "Os d'un adulte", 206, "206"], ["📅", "Jours dans une année", 365, "365"]]],
  ["Range du plus ancien au plus récent (année de naissance).", [["🏛️", "Jules César", -100, "−100"], ["👑", "Charlemagne", 742, "742"], ["🎖️", "Napoléon", 1769, "1769"], ["✒️", "Victor Hugo", 1802, "1802"]]],
];

// Plus ou moins : [question, réponse, unité, min, max, pas, réponse affichée (facultatif)]
const PLUSMOINS = [
  ["Combien de marches faut-il monter pour atteindre le sommet de la tour Eiffel ?", 1665, "marches", 0, 3000, 5],
  ["Combien d'os compte le squelette d'un adulte ?", 206, "os", 0, 500, 1],
  ["Quelle est la hauteur du mont Blanc ?", 4805, "mètres", 0, 10000, 5],
  ["En quelle année l'homme a-t-il marché sur la Lune pour la première fois ?", 1969, "", 1900, 2025, 1],
  ["Combien de pays font partie de l'Union européenne ?", 27, "pays", 0, 60, 1],
  ["Combien de touches compte un piano classique ?", 88, "touches", 0, 200, 1],
  ["Quelle distance sépare Paris de Marseille à vol d'oiseau ?", 660, "km", 0, 1500, 5],
  ["Combien de cœurs a une pieuvre ?", 3, "cœurs", 0, 10, 1],
  ["Combien de dents a un adulte, dents de sagesse comprises ?", 32, "dents", 0, 60, 1],
  ["En quelle année le Titanic a-t-il coulé ?", 1912, "", 1850, 2000, 1],
  ["Combien y a-t-il de minutes dans une journée ?", 1440, "minutes", 0, 3000, 10],
  ["Combien d'habitants compte la France ?", 68, "millions", 0, 150, 1],
  ["À quelle vitesse peut courir un guépard ?", 110, "km/h", 0, 200, 1],
  ["Combien de litres de sang a un adulte ?", 5, "litres", 0, 15, 1],
  ["En quelle année a eu lieu la prise de la Bastille ?", 1789, "", 1500, 2000, 1],
  ["Quelle est la profondeur du point le plus profond des océans ?", 11000, "mètres", 0, 20000, 100, "environ 11 000"],
  ["Combien de petits carrés colorés y a-t-il sur un Rubik's Cube classique ?", 54, "carrés", 0, 150, 1],
  ["En quelle année est sorti le premier iPhone ?", 2007, "", 1990, 2025, 1],
  ["Combien de secondes y a-t-il dans une heure ?", 3600, "secondes", 0, 10000, 10],
  ["Quel est le diamètre de la Terre ?", 12742, "km", 0, 50000, 100, "12 742"],
  ["Combien d'États composent les États-Unis ?", 50, "États", 0, 100, 1],
  ["Quelle est la température à la surface du Soleil ?", 5500, "°C", 0, 20000, 100, "environ 5 500"],
  ["Combien de joueurs a une équipe de football sur le terrain, en comptant le gardien ?", 11, "joueurs", 0, 30, 1],
  ["Combien de pays différents y a-t-il dans le monde (reconnus par l'ONU) ?", 193, "pays", 0, 400, 1],
  ["Combien de temps dure un vol Paris – New York (environ) ?", 8, "heures", 0, 24, 1],
];

// Image floue : [réponse, autres réponses acceptées, émoji, catégorie]
const FLOUES = [
  ["La statue de la Liberté", ["statue de la liberte", "statue liberte"], "🗽", "Monument"],
  ["Une girafe", ["girafe"], "🦒", "Animal"],
  ["Une guitare", ["guitare", "guitare electrique"], "🎸", "Objet"],
  ["Une pizza", ["pizza", "part de pizza"], "🍕", "Nourriture"],
  ["Une fusée", ["fusee"], "🚀", "Objet"],
  ["Un flamant rose", ["flamant rose", "flamant", "flamand rose", "flamand"], "🦩", "Animal"],
  ["La tour Eiffel", ["tour eiffel", "tour", "tour de tokyo"], "🗼", "Monument"],
  ["Une pieuvre", ["pieuvre", "poulpe", "un poulpe"], "🐙", "Animal"],
  ["Un volcan", ["volcan"], "🌋", "Paysage"],
  ["Un hamburger", ["hamburger", "burger", "un burger"], "🍔", "Nourriture"],
  ["Une grande roue", ["grande roue"], "🎡", "Objet"],
  ["Un hérisson", ["herisson"], "🦔", "Animal"],
  ["Un ours en peluche", ["ours en peluche", "nounours", "peluche", "doudou", "ourson"], "🧸", "Objet"],
  ["Un vélo", ["velo", "bicyclette", "un velo"], "🚲", "Objet"],
  ["Une pastèque", ["pasteque"], "🍉", "Nourriture"],
  ["Un pingouin", ["pingouin", "manchot", "un manchot"], "🐧", "Animal"],
  ["Un bonhomme de neige", ["bonhomme de neige", "bonhomme"], "⛄", "Objet"],
  ["Un crabe", ["crabe"], "🦀", "Animal"],
  ["Une trompette", ["trompette"], "🎺", "Objet"],
  ["Un cactus", ["cactus"], "🌵", "Plante"],
  ["Une tortue", ["tortue"], "🐢", "Animal"],
  ["Une licorne", ["licorne"], "🦄", "Animal"],
  ["Un hélicoptère", ["helicoptere"], "🚁", "Objet"],
  ["Un aimant", ["aimant"], "🧲", "Objet"],
  ["Un perroquet", ["perroquet", "ara"], "🦜", "Animal"],
  ["Un château", ["chateau", "chateau fort"], "🏰", "Monument"],
  ["Une citrouille", ["citrouille", "potiron"], "🎃", "Nourriture"],
  ["Une abeille", ["abeille"], "🐝", "Animal"],
  ["Un réveil", ["reveil", "horloge"], "⏰", "Objet"],
  ["Un dauphin", ["dauphin"], "🐬", "Animal"],
];

// Mémoire : émojis tirés au hasard pour la grille.
const MEMO = ["🍎", "🎸", "🚀", "🌍", "🌞", "🌈", "🍕", "🏀", "🚲", "🦁", "🐧", "🎈", "🎩", "🍩", "⚓", "🎲", "🔑", "🌵", "🐙", "🍄", "🦋", "🎁", "📷", "⏰", "🧲", "🍉", "🐢", "🚗", "🎺", "🧸", "🍦", "⚽", "🐝", "🌻", "🦊", "🛸", "🍒", "🎯", "🐳", "🔔"];

// Nom de fichier Twemoji d'un émoji (points de code en hexadécimal, sans le sélecteur FE0F hors séquences ZWJ).
function code(e) {
  const cps = [...e].map(c => c.codePointAt(0));
  const keep = cps.includes(0x200d) ? cps : cps.filter(c => c !== 0xfe0f);
  return keep.map(c => c.toString(16)).join("-");
}
function allEmoji() {
  const s = new Set();
  IMAGES.forEach(x => x[1].forEach(e => s.add(e)));
  FILMS.forEach(x => x[2].forEach(e => s.add(e)));
  ORDRE.forEach(x => x[1].forEach(c => s.add(c[0])));
  FLOUES.forEach(x => s.add(x[2]));
  MEMO.forEach(e => s.add(e));
  ["🦉", "🧠", "🔍", "🎬", "📅", "🧭", "🔎", "👁️"].forEach(e => s.add(e));
  return [...s];
}

module.exports = { ENIGMES, LOGIQUE, IMAGES, FILMS, ORDRE, PLUSMOINS, FLOUES, MEMO, code, allEmoji };
