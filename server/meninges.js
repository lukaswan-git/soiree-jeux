// Contenus de Wajin Méninges : jeux de mots et de culture, plutôt pour les grands.
// Tous les contenus sont écrits pour le site. Pour en ajouter, il suffit d'ajouter une ligne dans la bonne liste.

// ---------- Jeux à deux choix (une série, chacun à son rythme) ----------

// Masculin ou féminin : [mot, "m" ou "f"]. Des mots où l'on se trompe souvent.
const GENRE = [
  ["obélisque", "m"], ["haltère", "m"], ["apogée", "m"], ["astérisque", "m"], ["armistice", "m"], ["emblème", "m"], ["éloge", "m"],
  ["entracte", "m"], ["épiderme", "m"], ["équinoxe", "m"], ["hémisphère", "m"], ["intervalle", "m"], ["pétale", "m"], ["tentacule", "m"],
  ["termite", "m"], ["effluve", "m"], ["antidote", "m"], ["abîme", "m"], ["tubercule", "m"], ["pore", "m"], ["opprobre", "m"],
  ["aparté", "m"], ["astéroïde", "m"], ["globule", "m"], ["chrysanthème", "m"], ["camée", "m"], ["mausolée", "m"], ["trophée", "m"],
  ["scarabée", "m"], ["caducée", "m"], ["augure", "m"], ["exode", "m"], ["anathème", "m"], ["autographe", "m"], ["hospice", "m"],
  ["insigne", "m"], ["ulcère", "m"], ["planisphère", "m"], ["arpège", "m"], ["météore", "m"], ["pétiole", "m"], ["amiante", "m"],
  ["orbite", "f"], ["oasis", "f"], ["octave", "f"], ["ébène", "f"], ["épître", "f"], ["idole", "f"], ["molécule", "f"], ["nacre", "f"],
  ["urticaire", "f"], ["azalée", "f"], ["amnistie", "f"], ["anagramme", "f"], ["acné", "f"], ["alcôve", "f"], ["apostrophe", "f"],
  ["échappatoire", "f"], ["éphéméride", "f"], ["oriflamme", "f"], ["câpre", "f"], ["mandibule", "f"], ["gemme", "f"], ["icône", "f"],
  ["stalactite", "f"], ["stalagmite", "f"], ["paroi", "f"], ["ecchymose", "f"], ["épithète", "f"], ["atmosphère", "f"], ["argile", "f"],
  ["algèbre", "f"], ["hélice", "f"], ["omoplate", "f"], ["orque", "f"], ["sentinelle", "f"], ["dynamo", "f"], ["interview", "f"], ["moustiquaire", "f"]
];

// Vraie ou fausse expression : [expression, sens, vraie ?]. Les fausses sont inventées pour le jeu.
const EXPR = [
  ["Avoir un poil dans la main", "être paresseux", 1], ["Tirer les vers du nez", "faire parler quelqu'un", 1], ["Faire chou blanc", "échouer", 1],
  ["Poser un lapin", "ne pas venir à un rendez-vous", 1], ["Coûter les yeux de la tête", "coûter très cher", 1], ["Raconter des salades", "mentir", 1],
  ["Avoir un cœur d'artichaut", "tomber amoureux très facilement", 1], ["Mettre du beurre dans les épinards", "améliorer ses revenus", 1],
  ["Sucrer les fraises", "trembler en vieillissant", 1], ["Prendre la poudre d'escampette", "s'enfuir", 1], ["Payer en monnaie de singe", "ne pas payer du tout", 1],
  ["Tenir la chandelle", "être de trop auprès d'un couple", 1], ["Faire le pied de grue", "attendre longtemps debout", 1],
  ["Peigner la girafe", "faire un travail inutile", 1], ["Avoir d'autres chats à fouetter", "avoir plus important à faire", 1],
  ["Être chocolat", "être privé de ce qu'on espérait", 1], ["Avoir des oursins dans les poches", "être radin", 1], ["Rouler sur l'or", "être très riche", 1],
  ["Avoir maille à partir", "avoir un différend avec quelqu'un", 1], ["Ménager la chèvre et le chou", "ne froisser personne", 1],
  ["Être dans les choux", "être mal classé", 1], ["Mettre la puce à l'oreille", "éveiller un soupçon", 1], ["Avoir la moutarde qui monte au nez", "commencer à s'énerver", 1],
  ["Casser du sucre sur le dos", "dire du mal de quelqu'un en son absence", 1], ["Courir sur le haricot", "agacer quelqu'un", 1],
  ["Avoir le melon qui chante", "être très fier de soi", 0], ["Peindre la lune en bleu", "perdre son temps", 0], ["Compter les plumes du canard", "être trop pointilleux", 0],
  ["Sortir le parapluie au soleil", "être trop prudent", 0], ["Avoir un pigeon dans la tête", "être distrait", 0], ["Prendre le train des escargots", "être très lent", 0],
  ["Planter des choux sous la pluie", "faire quelque chose au mauvais moment", 0], ["Avoir les genoux en compote de poire", "être très fatigué", 0],
  ["Mettre du sel dans les chaussettes", "porter malheur", 0], ["Faire la valise du hérisson", "partir sans prévenir", 0],
  ["Avoir la tête en cerise", "rougir de honte", 0], ["Tirer la langue au vent", "se moquer du danger", 0], ["Nager dans la confiture", "être très heureux", 0],
  ["Avoir le cœur en pâte à crêpes", "être trop gentil", 0], ["Siffler dans la tasse", "parler pour ne rien dire", 0], ["Mordre la lune", "rêver trop grand", 0],
  ["Avoir un radis dans la poche", "être fauché", 0], ["Chausser les bottes du facteur", "colporter des ragots", 0], ["Faire le moulin à poivre", "hésiter longtemps", 0],
  ["Avoir les oreilles en chou-fleur", "écouter aux portes", 0], ["Ramer dans la soupe", "s'épuiser pour rien", 0]
];

// Dico ou pas dico : [mot, existe ?, sens si le mot existe]. Les faux mots sont inventés pour le jeu.
const DICO = [
  ["callipyge", 1, "qui a de belles fesses"], ["chafouin", 1, "sournois, rusé"], ["pusillanime", 1, "qui manque de courage"], ["hurluberlu", 1, "personne extravagante"],
  ["cacochyme", 1, "de santé fragile"], ["galimatias", 1, "discours confus"], ["brimborion", 1, "petit objet sans valeur"], ["coquecigrue", 1, "idée absurde"],
  ["billevesée", 1, "propos creux"], ["nyctalope", 1, "qui voit dans la nuit"], ["atrabilaire", 1, "de mauvaise humeur"], ["turlupiner", 1, "tracasser"],
  ["esbroufe", 1, "étalage pour impressionner"], ["mirliton", 1, "petit instrument à membrane"], ["pandiculation", 1, "le fait de s'étirer en bâillant"],
  ["ventripotent", 1, "qui a un gros ventre"], ["subreptice", 1, "fait en cachette"], ["bisbille", 1, "petite querelle"], ["carabistouille", 1, "bêtise, sornette"],
  ["emberlificoter", 1, "embrouiller"], ["abscons", 1, "difficile à comprendre"], ["trublion", 1, "fauteur de troubles"], ["vespasienne", 1, "urinoir public"],
  ["gourgandine", 1, "femme aux mœurs légères (vieilli)"], ["sérendipité", 1, "faire une découverte par hasard"], ["procrastiner", 1, "remettre au lendemain"],
  ["ostrogoth", 1, "personne grossière"], ["palinodie", 1, "changement brusque d'opinion"], ["vergogne", 1, "honte (dans « sans vergogne »)"], ["tarabiscoté", 1, "trop compliqué"],
  ["roupiller", 1, "dormir"], ["zigouiller", 1, "tuer (familier)"], ["scrogneugneu", 1, "juron d'un vieux grincheux"], ["cucurbitacée", 1, "famille de la citrouille"],
  ["crapoutier", 0], ["flimbouser", 0], ["pistrouille", 0], ["mordaillon", 0], ["brisquefin", 0], ["tarpignole", 0], ["frelupin", 0], ["cloustrer", 0],
  ["embarbouillon", 0], ["berlimbouse", 0], ["grisonnade", 0], ["calfeutrade", 0], ["ramponneux", 0], ["dirlipot", 0], ["chaplouter", 0], ["vasquiner", 0],
  ["mistigrouille", 0], ["pétrimolle", 0], ["badouflard", 0], ["scrapignol", 0], ["fourbillonner", 0], ["gardouche", 0], ["épistrance", 0], ["blaguemolle", 0]
];

// Orthographe : [bonne écriture, mauvaise écriture].
const ORTHO = [
  ["occurrence", "occurence"], ["développement", "dévelopement"], ["acquérir", "aquérir"], ["abréviation", "abbréviation"], ["bizarre", "bizzare"],
  ["connexion", "connection"], ["dilemme", "dilemne"], ["exagérer", "exhagérer"], ["hétéroclite", "hétéroclyte"], ["langage", "language"],
  ["mnémotechnique", "mnémotecnique"], ["parallèle", "parralèle"], ["rémunération", "rénumération"], ["satellite", "sattelite"], ["pérenne", "pérène"],
  ["accueil", "acceuil"], ["apparaître", "aparaître"], ["aéroport", "aréoport"], ["infarctus", "infractus"], ["hypothèse", "hypotèse"],
  ["échalote", "échalotte"], ["courrier", "courier"], ["rationnel", "rationel"], ["saugrenu", "sogrenu"], ["pantomime", "pantomine"],
  ["appellation", "appelation"], ["asymétrie", "assymétrie"], ["abasourdi", "abassourdi"], ["persifler", "persiffler"], ["exorbitant", "exhorbitant"],
  ["hiérarchie", "hièrarchie"], ["quincaillerie", "quinquaillerie"], ["rhinocéros", "rhinoceros"], ["chrysanthème", "chrysantème"], ["ornithorynque", "ornitorynque"],
  ["acupuncture", "accupuncture"], ["catalogue", "cathalogue"], ["événement", "évènnement"], ["nonobstant", "nonnobstant"], ["girofle", "giroffle"],
  ["guérilla", "guérillia"], ["imbécillité", "imbécilité"], ["patronage", "patronnage"], ["bonhomie", "bonhommie"], ["siffler", "sifler"]
];

// Le duo : [question, bonne réponse, mauvaise réponse].
const DUO = [
  ["Capitale de l'Australie ?", "Canberra", "Sydney"], ["Auteur de « L'Étranger » ?", "Albert Camus", "Jean-Paul Sartre"],
  ["Peintre de « La Nuit étoilée » ?", "Vincent van Gogh", "Claude Monet"], ["Combien de cœurs a une pieuvre ?", "3", "1"],
  ["Symbole chimique du fer ?", "Fe", "Fr"], ["Planète la plus chaude du système solaire ?", "Vénus", "Mercure"],
  ["Langue officielle du Brésil ?", "le portugais", "l'espagnol"], ["Compositeur des « Quatre Saisons » ?", "Vivaldi", "Mozart"],
  ["« Je pense, donc je suis » ?", "Descartes", "Pascal"], ["Capitale du Canada ?", "Ottawa", "Toronto"],
  ["Pays le plus peuplé du monde en 2024 ?", "l'Inde", "la Chine"], ["Os le plus long du corps humain ?", "le fémur", "le tibia"],
  ["Ville natale de Napoléon ?", "Ajaccio", "Bastia"], ["Sculpteur du « Penseur » ?", "Auguste Rodin", "Michel-Ange"],
  ["Monnaie du Japon ?", "le yen", "le won"], ["Inventeur de la pile électrique ?", "Alessandro Volta", "André-Marie Ampère"],
  ["Plus long fleuve de France ?", "la Loire", "la Seine"], ["Auteur des « Fleurs du mal » ?", "Charles Baudelaire", "Arthur Rimbaud"],
  ["Année de la chute du mur de Berlin ?", "1989", "1991"], ["Plus grand océan du monde ?", "le Pacifique", "l'Atlantique"],
  ["Combien de cordes sur un violon ?", "4", "6"], ["Auteur de « Germinal » ?", "Émile Zola", "Gustave Flaubert"],
  ["Capitale de la Turquie ?", "Ankara", "Istanbul"], ["Combien de joueurs dans une équipe de handball sur le terrain ?", "7", "6"],
  ["Gaz le plus abondant dans l'air ?", "l'azote", "l'oxygène"], ["Premier président de la Ve République ?", "Charles de Gaulle", "Georges Pompidou"],
  ["Pays d'origine du tango ?", "l'Argentine", "l'Espagne"], ["Qui a peint « La Joconde » ?", "Léonard de Vinci", "Raphaël"],
  ["Combien de temps la lumière du Soleil met-elle pour nous arriver ?", "environ 8 minutes", "environ 8 secondes"],
  ["Plus haut sommet d'Afrique ?", "le Kilimandjaro", "le mont Kenya"], ["Héros du roman de Cervantès ?", "Don Quichotte", "Don Juan"],
  ["Animal terrestre le plus rapide ?", "le guépard", "l'antilope"], ["Auteur du « Petit Prince » ?", "Antoine de Saint-Exupéry", "Marcel Pagnol"],
  ["Combien de côtés a un hexagone ?", "6", "8"], ["Qui a écrit « Roméo et Juliette » ?", "Shakespeare", "Molière"],
  ["Capitale de la Nouvelle-Zélande ?", "Wellington", "Auckland"], ["Métal liquide à température ambiante ?", "le mercure", "le plomb"],
  ["Mer la plus salée ?", "la mer Morte", "la mer Rouge"], ["Combien de pattes a une araignée ?", "8", "6"],
  ["En quelle année l'euro est-il arrivé en pièces et billets ?", "2002", "1999"]
];

// ---------- Jeux à taper (une série, chacun à son rythme) ----------

// Titres détournés : [titre détourné, vrai titre, autres réponses acceptées, catégorie].
const TITRES = [
  ["L'Incroyable Sort d'Amélie Poulain", "Le Fabuleux Destin d'Amélie Poulain", ["Amélie Poulain", "Le fabuleux destin d'Amélie"], "Film"],
  ["Bon retour chez les Nordistes", "Bienvenue chez les Ch'tis", ["Bienvenue chez les chtis"], "Film"],
  ["Le Souper d'idiots", "Le Dîner de cons", [], "Film"], ["L'Existence est jolie", "La vie est belle", [], "Film"],
  ["Demi-tour vers l'avenir", "Retour vers le futur", [], "Film"], ["Le Monarque félin", "Le Roi Lion", [], "Dessin animé"],
  ["La Jolie et l'Animal", "La Belle et la Bête", [], "Dessin animé"], ["Les Hâlés font de la glisse", "Les Bronzés font du ski", [], "Film"],
  ["Le Mutisme des moutons", "Le Silence des agneaux", [], "Film"], ["Autant en embarque la brise", "Autant en emporte le vent", [], "Film"],
  ["Les Oncles tireurs", "Les Tontons flingueurs", [], "Film"], ["Le Papa Noël est un déchet", "Le père Noël est une ordure", [], "Film"],
  ["Le Jeune Souverain", "Le Petit Prince", [], "Livre"], ["Vingt mille kilomètres sous les océans", "Vingt mille lieues sous les mers", ["20000 lieues sous les mers"], "Livre"],
  ["Le Carmin et l'Ébène", "Le Rouge et le Noir", [], "Livre"], ["Les Malheureux", "Les Misérables", [], "Livre"],
  ["Le Baron de Monte-Cristo", "Le Comte de Monte-Cristo", [], "Livre"], ["Les Trois Fusiliers", "Les Trois Mousquetaires", [], "Livre"],
  ["Le Quotidien en fuchsia", "La Vie en rose", [], "Chanson"], ["Non, je ne déplore rien", "Non, je ne regrette rien", ["je ne regrette rien"], "Chanson"],
  ["Donc on remue", "Alors on danse", [], "Chanson"], ["Les Étangs du Connemara", "Les Lacs du Connemara", [], "Chanson"],
  ["Ne m'abandonne pas", "Ne me quitte pas", [], "Chanson"], ["Le Fauve a péri cette nuit", "Le lion est mort ce soir", [], "Chanson"],
  ["Le Géant azur", "Le Grand Bleu", [], "Film"], ["La Grosse Balade", "La Grande Vadrouille", [], "Film"],
  ["Les Crocs de l'océan", "Les Dents de la mer", [], "Film"], ["Le Gentil, le Costaud et l'Escroc", "Le Bon, la Brute et le Truand", [], "Film"],
  ["On doit secourir le militaire Ryan", "Il faut sauver le soldat Ryan", [], "Film"], ["Harry Potter au collège des magiciens", "Harry Potter à l'école des sorciers", [], "Film"],
  ["La Souveraine des flocons", "La Reine des neiges", [], "Dessin animé"], ["L'Univers de Nemo", "Le Monde de Nemo", [], "Dessin animé"],
  ["Les Péripéties de Rabbi Jacob", "Les Aventures de Rabbi Jacob", [], "Film"], ["Le Coyote de Wall Street", "Le Loup de Wall Street", [], "Film"],
  ["Flibustiers des Antilles", "Pirates des Caraïbes", [], "Film"], ["Les Flammes de la passion", "Les Feux de l'amour", [], "Série"],
  ["Plus jolie l'existence", "Plus belle la vie", [], "Série"],
  ["Le Cinquième Composant", "Le Cinquième Élément", [], "Film"], ["Les Gamins de la chorale", "Les Choristes", [], "Film"],
  ["Le Crapaud et le Bœuf", "La Grenouille et le Bœuf", ["la grenouille qui veut se faire aussi grosse que le boeuf"], "Fable"],
  ["La Fourmi et la Sauterelle", "La Cigale et la Fourmi", [], "Fable"], ["Le Renard et le Freux", "Le Corbeau et le Renard", [], "Fable"],
  ["Le Vieillard et l'Océan", "Le Vieil Homme et la Mer", [], "Livre"], ["Les Liaisons risquées", "Les Liaisons dangereuses", [], "Livre"],
  ["La Panthère rosée", "La Panthère rose", [], "Film"], ["Le Banquet de Babette", "Le Festin de Babette", [], "Film"]
];

// Expressions à compléter : [expression avec ___, mot manquant, autres réponses, sens].
const TROU = [
  ["Avoir un poil dans la ___", "main", [], "être paresseux"], ["Tirer les vers du ___", "nez", [], "faire parler quelqu'un"],
  ["Faire ___ blanc", "chou", [], "échouer"], ["Prendre la poudre d'___", "escampette", [], "s'enfuir"], ["Avoir maille à ___", "partir", [], "avoir un différend"],
  ["Payer en monnaie de ___", "singe", [], "ne pas payer"], ["Tenir la ___", "chandelle", [], "être de trop auprès d'un couple"],
  ["Faire le pied de ___", "grue", [], "attendre longtemps"], ["Ménager la chèvre et le ___", "chou", [], "ne froisser personne"],
  ["Peigner la ___", "girafe", [], "faire un travail inutile"], ["Se mettre sur son trente et ___", "un", [], "s'habiller très chic"],
  ["Être muet comme une ___", "carpe", [], "ne rien dire"], ["Chercher midi à quatorze ___", "heures", [], "compliquer les choses"],
  ["Mettre du beurre dans les ___", "épinards", [], "améliorer ses revenus"], ["Vendre la peau de l'ours avant de l'avoir ___", "tué", ["tue"], "se réjouir trop tôt"],
  ["Faire la grasse ___", "matinée", [], "dormir tard"], ["Battre le fer tant qu'il est ___", "chaud", [], "profiter du bon moment"],
  ["Revenir à ses ___", "moutons", [], "reprendre le sujet"], ["Avoir du ___ sur la planche", "pain", [], "avoir beaucoup de travail"],
  ["Se faire rouler dans la ___", "farine", [], "se faire duper"], ["Mettre la charrue avant les ___", "bœufs", ["boeufs"], "faire les choses dans le désordre"],
  ["Rire ___", "jaune", [], "rire à contrecœur"], ["Avoir des ___ dans les poches", "oursins", [], "être radin"], ["Faire d'une pierre deux ___", "coups", [], "obtenir deux résultats d'un coup"],
  ["Il pleut des ___", "cordes", [], "il pleut très fort"], ["Monter sur ses grands ___", "chevaux", [], "se mettre en colère"],
  ["Mener quelqu'un en ___", "bateau", [], "le tromper"], ["Être gai comme un ___", "pinson", [], "être très joyeux"],
  ["Avoir la tête dans le ___", "guidon", [], "foncer sans prendre de recul"],
  ["Couper l'herbe sous le ___", "pied", [], "devancer quelqu'un"], ["Tomber dans le ___", "panneau", [], "se faire piéger"],
  ["Avoir un ___ dans le pâté", "cheveu", [], "avoir un problème"], ["Mettre de l'eau dans son ___", "vin", [], "se modérer"],
  ["Être sur la ___ (en position délicate)", "sellette", [], "être jugé, en danger"], ["Ne pas être dans son ___", "assiette", [], "ne pas se sentir bien"],
  ["Avoir le ___ à l'ouvrage", "cœur", ["coeur"], "travailler avec envie"], ["Ce n'est pas la mer à ___", "boire", [], "ce n'est pas si difficile"],
  ["Faire contre mauvaise fortune bon ___", "cœur", ["coeur"], "garder le moral"], ["Avoir les yeux plus gros que le ___", "ventre", [], "voir trop grand"],
  ["Mettre les petits plats dans les ___", "grands", [], "recevoir avec soin"], ["Être réglé comme du papier à ___", "musique", [], "être très organisé"],
  ["Être dans de beaux ___", "draps", [], "être dans une situation difficile"], ["Tourner autour du ___", "pot", [], "ne pas aller droit au but"]
];

// Mots à démêler : [mot, syllabes dans l'ordre, définition].
const DEMELER = [
  ["procrastination", ["PRO", "CRAS", "TI", "NA", "TION"], "tendance à tout remettre au lendemain"], ["rhododendron", ["RHO", "DO", "DEN", "DRON"], "arbuste à grosses fleurs"],
  ["ornithorynque", ["OR", "NI", "THO", "RYNQUE"], "mammifère à bec de canard"], ["hippopotame", ["HIP", "PO", "PO", "TAME"], "gros animal des fleuves africains"],
  ["abracadabrant", ["A", "BRA", "CA", "DA", "BRANT"], "invraisemblable"], ["parallélépipède", ["PA", "RAL", "LÉ", "LÉ", "PI", "PÈDE"], "solide à six faces"],
  ["kaléidoscope", ["KA", "LÉI", "DO", "SCOPE"], "tube à miroirs plein de couleurs"], ["mnémotechnique", ["MNÉ", "MO", "TECH", "NIQUE"], "qui aide la mémoire"],
  ["photosynthèse", ["PHO", "TO", "SYN", "THÈSE"], "les plantes en vivent grâce à la lumière"], ["circonvolution", ["CIR", "CON", "VO", "LU", "TION"], "détour, enroulement"],
  ["électroménager", ["É", "LEC", "TRO", "MÉ", "NA", "GER"], "frigo, lave-linge, four…"], ["météorologie", ["MÉ", "TÉO", "RO", "LO", "GIE"], "science du temps qu'il fait"],
  ["chrysanthème", ["CHRY", "SAN", "THÈME"], "fleur de la Toussaint"], ["extraordinaire", ["EX", "TRA", "OR", "DI", "NAIRE"], "hors du commun"],
  ["kinésithérapeute", ["KI", "NÉ", "SI", "THÉ", "RA", "PEUTE"], "soigne par le mouvement"], ["hélicoptère", ["HÉ", "LI", "COP", "TÈRE"], "appareil à hélices qui vole"],
  ["imperturbable", ["IM", "PER", "TUR", "BA", "BLE"], "que rien ne trouble"], ["saltimbanque", ["SAL", "TIM", "BAN", "QUE"], "artiste de rue"],
  ["tergiversation", ["TER", "GI", "VER", "SA", "TION"], "hésitation pour gagner du temps"], ["hurluberlu", ["HUR", "LU", "BER", "LU"], "personne farfelue"],
  ["pérégrination", ["PÉ", "RÉ", "GRI", "NA", "TION"], "long voyage plein de détours"], ["galimatias", ["GA", "LI", "MA", "TIAS"], "discours confus"],
  ["rocambolesque", ["RO", "CAM", "BO", "LES", "QUE"], "plein de rebondissements extravagants"], ["pusillanime", ["PU", "SIL", "LA", "NIME"], "qui manque de courage"],
  ["ventriloque", ["VEN", "TRI", "LO", "QUE"], "parle sans bouger les lèvres"], ["stéthoscope", ["STÉ", "THO", "SCOPE"], "le médecin s'en sert pour écouter"],
  ["philanthrope", ["PHI", "LAN", "THROPE"], "qui aide les autres sans intérêt"], ["anticonformiste", ["AN", "TI", "CON", "FOR", "MISTE"], "qui refuse les normes"],
  ["paléontologue", ["PA", "LÉ", "ON", "TO", "LO", "GUE"], "spécialiste des fossiles"], ["onomatopée", ["O", "NO", "MA", "TO", "PÉE"], "mot qui imite un bruit"]
];

// Mot mystère : [mot, autres réponses, 6 indices du plus flou au plus clair].
const MYSTERE = [
  ["lune", [], ["croissant", "miel", "Pierrot", "marée", "éclipse", "Apollo"]], ["piano", [], ["queue", "droit", "Chopin", "touches", "pédales", "clavier"]],
  ["nez", [], ["Cyrano", "Pinocchio", "flair", "rhume", "narine", "mouchoir"]], ["pomme", [], ["Newton", "Adam", "Blanche-Neige", "Normandie", "cidre", "tarte"]],
  ["clé", ["cle", "clef"], ["sol", "voûte", "anglaise", "trousseau", "serrure", "porte"]], ["lion", [], ["Belfort", "Richard", "zodiaque", "savane", "crinière", "rugir"]],
  ["étoile", ["etoile"], ["Michelin", "shérif", "David", "polaire", "filante", "constellation"]], ["bouchon", [], ["Lyon", "embouteillage", "pêche", "liège", "champagne", "bouteille"]],
  ["verre", [], ["Cendrillon", "Murano", "lunettes", "vitre", "trinquer", "boire"]], ["feuille", [], ["chou", "impôt", "mille", "morte", "arbre", "papier"]],
  ["tour", [], ["Pise", "magie", "échecs", "manège", "France", "Eiffel"]], ["mouton", [], ["Panurge", "Dolly", "compter", "berger", "laine", "bêler"]],
  ["canard", [], ["enchaîné", "laqué", "Donald", "confit", "mare", "coin-coin"]], ["plume", [], ["poids", "paon", "oie", "écrivain", "oreiller", "stylo"]],
  ["chocolat", [], ["Charlie", "Suisse", "Pâques", "noir", "cacao", "tablette"]], ["or", [], ["Midas", "ruée", "carat", "lingot", "médaille", "bijou"]],
  ["miroir", [], ["Narcisse", "malheur", "Versailles", "Blanche-Neige", "reflet", "glace"]], ["sel", [], ["Gandhi", "Guérande", "mer Morte", "poivre", "salière", "saler"]],
  ["neige", [], ["Kilimandjaro", "Blanche", "boule", "bonhomme", "flocon", "ski"]], ["rose", [], ["Petit Prince", "guerre", "épine", "vie", "pétale", "bouquet"]],
  ["œuf", ["oeuf"], ["Colomb", "Fabergé", "Pâques", "coque", "poule", "omelette"]], ["train", [], ["Orient-Express", "fantôme", "vie", "quai", "wagon", "gare"]],
  ["chapeau", [], ["melon", "bas les", "magicien", "lapin", "feutre", "tête"]], ["ballon", [], ["Or", "rouge", "dirigeable", "rugby", "gonfler", "football"]],
  ["livre", [], ["sterling", "Guinness", "poche", "chapitre", "page", "bibliothèque"]], ["serpent", [], ["Ève", "Kaa", "mue", "sonnette", "venin", "siffler"]],
  ["bougie", [], ["Jablochkoff", "anniversaire", "mèche", "cire", "souffler", "flamme"]], ["cloche", [], ["Notre-Dame", "Pâques", "fromage", "sonner", "clocher", "église"]]
];

// Le mot commun : [mot, autres réponses, 5 expressions où il manque].
const COMMUN = [
  ["chat", [], ["Avoir un ___ dans la gorge", "Donner sa langue au ___", "Appeler un ___ un ___", "Il n'y a pas un ___", "Jouer au ___ et à la souris"]],
  ["loup", [], ["Un froid de ___", "Entre chien et ___", "Se jeter dans la gueule du ___", "Marcher à pas de ___", "Quand on parle du ___…"]],
  ["chien", [], ["Un temps de ___", "Avoir du ___", "Se regarder en ___s de faïence", "Malade comme un ___", "Avoir un mal de ___"]],
  ["pied", [], ["Casser les ___s", "Faire des ___s et des mains", "Mettre les ___s dans le plat", "Au ___ de la lettre", "Partir du bon ___"]],
  ["main", [], ["Avoir la ___ verte", "Prendre la ___ dans le sac", "Haut les ___s", "Donner un coup de ___", "Avoir un poil dans la ___"]],
  ["tête", ["tete"], ["Avoir la grosse ___", "Se creuser la ___", "Tenir ___", "Garder la ___ froide", "Coûter les yeux de la ___"]],
  ["cœur", ["coeur"], ["Avoir le ___ sur la main", "Par ___", "Avoir un ___ d'artichaut", "Mettre du ___ à l'ouvrage", "Avoir mal au ___"]],
  ["nez", [], ["Mener par le bout du ___", "Avoir le ___ creux", "Se casser le ___", "Ça lui pend au ___", "Tirer les vers du ___"]],
  ["œil", ["oeil"], ["Avoir le compas dans l'___", "Coup d'___", "À l'___ nu", "Tourner de l'___", "Mon ___ !"]],
  ["eau", [], ["Mettre de l'___ dans son vin", "Tomber à l'___", "Il y a de l'___ dans le gaz", "Avoir l'___ à la bouche", "Comme deux gouttes d'___"]],
  ["pain", [], ["Avoir du ___ sur la planche", "Ça ne mange pas de ___", "Se vendre comme des petits ___s", "Long comme un jour sans ___", "Pour une bouchée de ___"]],
  ["feu", [], ["Il n'y a pas le ___ au lac", "Jouer avec le ___", "Péter le ___", "Ne pas faire long ___", "Mettre sa main au ___"]],
  ["ciel", [], ["Tomber du ___", "Remuer ___ et terre", "Être au septième ___", "Aide-toi, le ___ t'aidera", "Un coup de tonnerre dans un ___ serein"]],
  ["bras", [], ["Avoir le ___ long", "Les ___ m'en tombent", "Baisser les ___", "Coûter un ___", "Être le ___ droit de quelqu'un"]],
  ["dent", [], ["Avoir la ___ dure", "Être armé jusqu'aux ___s", "Garder une ___ contre quelqu'un", "Se casser les ___s", "Mordre à belles ___s"]],
  ["poule", [], ["Quand les ___s auront des dents", "Avoir la chair de ___", "Se coucher avec les ___s", "Une ___ mouillée", "Mère ___"]],
  ["temps", [], ["Prendre du bon ___", "Tuer le ___", "Par les ___ qui courent", "Le ___, c'est de l'argent", "Un ___ de chien"]],
  ["mouche", [], ["Faire la ___ du coche", "Prendre la ___", "Fine ___", "Quelle ___ t'a piqué ?", "On n'attrape pas les ___s avec du vinaigre"]],
  ["lune", [], ["Être dans la ___", "Promettre la ___", "___ de miel", "Demander la ___", "Tomber de la ___"]],
  ["sang", [], ["Se faire du mauvais ___", "Avoir le ___ chaud", "Mon ___ n'a fait qu'un tour", "Garder son ___-froid", "Avoir du ___ bleu"]],
  ["oreille", [], ["Mettre la puce à l'___", "Dormir sur ses deux ___s", "Faire la sourde ___", "Avoir l'___ fine", "Tirer l'___"]],
  ["fil", [], ["Donner du ___ à retordre", "Ne tenir qu'à un ___", "Au ___ de l'eau", "Passer un coup de ___", "De ___ en aiguille"]]
];

// Alphabet à thème : [thème, [[mot, définition], …] dans l'ordre alphabétique]. On en tire 10 à la suite.
const ALPHA = [
  ["La cuisine", [["ail", "gousse à l'odeur forte"], ["béchamel", "sauce blanche au beurre, farine et lait"], ["crêpe", "on la fait sauter à la Chandeleur"], ["daube", "ragoût mijoté au vin"],
    ["échalote", "petit bulbe proche de l'oignon"], ["flamber", "arroser d'alcool et allumer"], ["gratin", "plat doré au four"], ["hachoir", "ustensile pour couper menu"],
    ["julienne", "légumes coupés en fins bâtonnets"], ["louche", "grande cuillère pour servir la soupe"], ["mijoter", "cuire doucement et longtemps"], ["poêle", "on y fait les omelettes"],
    ["roux", "mélange de beurre et de farine cuits"], ["soufflé", "plat qui gonfle au four"], ["tamis", "pour passer la farine"], ["vinaigrette", "sauce de la salade"]]],
  ["La musique", [["accordéon", "instrument à soufflet et à boutons"], ["basson", "gros instrument à vent en bois"], ["clarinette", "instrument à anche, noir, en bois"], ["diapason", "il donne le la"],
    ["fanfare", "orchestre de cuivres qui défile"], ["guitare", "six cordes et une rosace"], ["harpe", "grand cadre à cordes pincées"], ["jazz", "musique née à La Nouvelle-Orléans"],
    ["métronome", "il bat la mesure"], ["opéra", "pièce de théâtre chantée"], ["piano", "88 touches noires et blanches"], ["quatuor", "groupe de quatre musiciens"],
    ["requiem", "messe pour les morts"], ["solfège", "apprentissage de la lecture des notes"], ["trompette", "cuivre à trois pistons"], ["violoncelle", "gros violon qu'on joue assis"], ["xylophone", "lames de bois frappées"]]],
  ["La géographie", [["archipel", "groupe d'îles"], ["baie", "échancrure du littoral"], ["cap", "pointe de terre dans la mer"], ["delta", "embouchure en éventail"], ["estuaire", "embouchure large d'un fleuve"],
    ["fjord", "vallée glaciaire envahie par la mer"], ["glacier", "fleuve de glace"], ["isthme", "bande de terre entre deux mers"], ["lagune", "étendue d'eau salée près de la mer"],
    ["méandre", "courbe d'une rivière"], ["oasis", "point d'eau dans le désert"], ["péninsule", "grande presqu'île"], ["récif", "rocher à fleur d'eau"], ["steppe", "grande plaine d'herbes"],
    ["toundra", "plaine froide sans arbres"], ["volcan", "montagne qui crache de la lave"]]],
  ["Le corps humain", [["aorte", "la plus grosse artère"], ["biceps", "muscle du bras qu'on gonfle"], ["clavicule", "os entre l'épaule et le sternum"], ["diaphragme", "muscle de la respiration"],
    ["estomac", "on y digère"], ["fémur", "os de la cuisse"], ["genou", "articulation de la jambe"], ["hanche", "articulation du bassin"], ["iris", "partie colorée de l'œil"], ["larynx", "organe de la voix"],
    ["mâchoire", "elle porte les dents"], ["nombril", "au milieu du ventre"], ["omoplate", "os plat du dos"], ["poumon", "on en a deux pour respirer"], ["rotule", "petit os devant le genou"],
    ["sternum", "os plat au milieu de la poitrine"], ["tibia", "os de la jambe, devant"], ["vertèbre", "os de la colonne"]]],
  ["Les animaux", [["albatros", "grand oiseau des mers"], ["blaireau", "il creuse des terriers, museau rayé"], ["caméléon", "il change de couleur"], ["dromadaire", "une seule bosse"],
    ["écureuil", "il cache des noisettes"], ["flamant", "oiseau rose sur une patte"], ["gorille", "le plus grand des singes"], ["hérisson", "boule de piquants"], ["iguane", "grand lézard vert"],
    ["jaguar", "félin tacheté d'Amérique"], ["kangourou", "il porte son petit dans une poche"], ["lynx", "félin aux oreilles à pinceaux"], ["marmotte", "elle siffle et dort tout l'hiver"],
    ["narval", "baleine à longue défense"], ["ornithorynque", "mammifère qui pond des œufs"], ["pélican", "bec à poche"], ["salamandre", "amphibien noir et jaune"], ["toucan", "énorme bec coloré"],
    ["vautour", "rapace charognard"], ["zèbre", "rayé noir et blanc"]]],
  ["Les métiers", [["apiculteur", "il élève des abeilles"], ["boulanger", "il fait le pain"], ["charpentier", "il pose les poutres du toit"], ["dentiste", "il soigne les caries"],
    ["ébéniste", "il fabrique des meubles fins"], ["fleuriste", "elle compose des bouquets"], ["géomètre", "il mesure les terrains"], ["horloger", "il répare les montres"],
    ["infirmier", "il fait les piqûres"], ["jardinier", "il entretient les plantes"], ["luthier", "il fabrique des violons"], ["menuisier", "il travaille le bois des portes et fenêtres"],
    ["notaire", "il rédige les actes officiels"], ["opticien", "il vend des lunettes"], ["pâtissier", "il fait les gâteaux"], ["sommelier", "il conseille les vins"], ["tailleur", "il coud les costumes"],
    ["vétérinaire", "il soigne les animaux"]]],
  ["Le sport", [["arbitre", "il siffle les fautes"], ["badminton", "on y joue avec un volant"], ["corner", "coup de pied depuis le coin"], ["dribble", "éviter un adversaire balle au pied"],
    ["escrime", "sport de l'épée et du fleuret"], ["golf", "18 trous sur un parcours"], ["haltérophilie", "soulever des barres très lourdes"], ["judo", "art martial en kimono"],
    ["kayak", "embarcation à pagaie double"], ["lutte", "combat au corps à corps"], ["marathon", "42,195 km"], ["natation", "sport de la piscine"], ["penalty", "tir au but à onze mètres"],
    ["rugby", "ballon ovale"], ["slalom", "descente entre des portes"], ["tennis", "Roland-Garros"], ["volley", "ballon par-dessus un filet, sans le laisser tomber"]]]
];

// Petit bac : catégories et mots acceptés (sans souci des accents ni des majuscules). On tire une lettre qui a assez de mots.
const BAC = {
  "Un pays": "afghanistan, afrique du sud, albanie, algérie, allemagne, andorre, angleterre, angola, arabie saoudite, argentine, arménie, australie, autriche, azerbaïdjan, bahamas, bangladesh, belgique, bénin, bhoutan, biélorussie, birmanie, bolivie, bosnie, botswana, brésil, bulgarie, burkina faso, burundi, cambodge, cameroun, canada, cap-vert, chili, chine, chypre, colombie, comores, congo, corée, corée du sud, corée du nord, costa rica, côte d'ivoire, croatie, cuba, danemark, djibouti, écosse, égypte, émirats arabes unis, équateur, érythrée, espagne, estonie, états-unis, éthiopie, fidji, finlande, france, gabon, gambie, géorgie, ghana, grèce, guatemala, guinée, guyana, haïti, honduras, hongrie, inde, indonésie, irak, iran, irlande, islande, israël, italie, jamaïque, japon, jordanie, kazakhstan, kenya, kirghizistan, kosovo, koweït, laos, lesotho, lettonie, liban, liberia, libye, liechtenstein, lituanie, luxembourg, macédoine, madagascar, malaisie, malawi, maldives, mali, malte, maroc, maurice, mauritanie, mexique, moldavie, monaco, mongolie, monténégro, mozambique, namibie, népal, nicaragua, niger, nigeria, norvège, nouvelle-zélande, oman, ouganda, ouzbékistan, pakistan, palestine, panama, paraguay, pays-bas, pérou, philippines, pologne, portugal, qatar, roumanie, royaume-uni, russie, rwanda, salvador, sénégal, serbie, singapour, slovaquie, slovénie, somalie, soudan, sri lanka, suède, suisse, syrie, tadjikistan, tanzanie, tchad, tchéquie, thaïlande, togo, tunisie, turquie, ukraine, uruguay, vanuatu, vatican, venezuela, vietnam, yémen, zambie, zimbabwe",
  "Une capitale": "abuja, accra, addis-abeba, alger, amman, amsterdam, ankara, athènes, bagdad, bakou, bamako, bangkok, berlin, berne, beyrouth, bogota, brasilia, bratislava, bruxelles, bucarest, budapest, buenos aires, le caire, canberra, caracas, copenhague, dakar, damas, doha, dublin, hanoï, helsinki, islamabad, jakarta, kaboul, kiev, kinshasa, lima, lisbonne, ljubljana, londres, luxembourg, madrid, manille, mexico, minsk, monaco, moscou, nairobi, new delhi, niamey, oslo, ottawa, ouagadougou, panama, paris, pékin, prague, pretoria, quito, rabat, reykjavik, riga, rome, santiago, sarajevo, séoul, singapour, sofia, stockholm, tallinn, tachkent, téhéran, tirana, tokyo, tunis, varsovie, vienne, vilnius, washington, wellington, yaoundé, zagreb",
  "Une ville de France": "abbeville, agen, aix-en-provence, ajaccio, albi, amiens, angers, angoulême, annecy, antibes, arles, arras, auxerre, avignon, bastia, bayonne, beauvais, besançon, béziers, biarritz, blois, bordeaux, boulogne, bourges, brest, caen, calais, cannes, carcassonne, chambéry, chartres, cherbourg, clermont-ferrand, colmar, dijon, dunkerque, évreux, évian, fréjus, gap, grenoble, hyères, istres, laval, le havre, le mans, lens, lille, limoges, lorient, lourdes, lyon, mâcon, marseille, metz, montauban, montpellier, mulhouse, nancy, nantes, narbonne, nevers, nice, nîmes, niort, orléans, paris, pau, perpignan, poitiers, quimper, reims, rennes, roanne, rodez, rouen, saint-étienne, saint-malo, saint-tropez, sedan, sète, strasbourg, tarbes, toulon, toulouse, tours, troyes, valence, valenciennes, vannes, versailles, vichy, vienne",
  "Un animal": "abeille, aigle, albatros, alligator, alpaga, anaconda, âne, antilope, araignée, autruche, baleine, belette, biche, bison, blaireau, bouc, bouquetin, brebis, buffle, caille, calamar, caméléon, canard, canari, castor, cerf, chameau, chamois, chat, chauve-souris, cheval, chèvre, chien, chimpanzé, chouette, cigale, cigogne, cobra, coccinelle, cochon, colibri, coq, corbeau, crabe, crapaud, crevette, crocodile, cygne, daim, dauphin, dinde, dindon, dromadaire, écureuil, éléphant, escargot, espadon, faisan, faucon, fourmi, furet, gazelle, geai, gecko, girafe, gorille, grenouille, grillon, guépard, guêpe, hamster, hareng, hérisson, héron, hibou, hippopotame, hirondelle, homard, hyène, ibis, iguane, impala, jaguar, kangourou, koala, lama, lapin, lézard, libellule, lièvre, lion, loup, loutre, lynx, macaque, manchot, marmotte, merle, mouette, mouche, moustique, mouton, mulet, narval, oie, orque, ours, oursin, panda, panthère, paon, papillon, perroquet, phoque, pie, pigeon, pingouin, piranha, poule, poulpe, puma, puce, putois, raie, rat, renard, renne, requin, rhinocéros, rouge-gorge, sanglier, sardine, sauterelle, scorpion, serpent, singe, souris, suricate, tapir, taupe, tatou, tigre, tortue, toucan, truite, vache, vautour, ver de terre, vipère, wapiti, yack, zèbre, zébu",
  "Un fruit ou un légume": "abricot, ail, ananas, artichaut, asperge, aubergine, avocat, banane, betterave, brocoli, carotte, cassis, céleri, cerise, champignon, châtaigne, chou, chou-fleur, citron, citrouille, clémentine, concombre, courge, courgette, datte, échalote, endive, épinard, figue, fenouil, fraise, framboise, grenade, groseille, haricot, kaki, kiwi, litchi, mandarine, mangue, melon, mirabelle, mûre, myrtille, navet, nectarine, noisette, noix, oignon, olive, orange, pamplemousse, panais, papaye, pastèque, pêche, petit pois, piment, poire, poireau, poivron, pomme, pomme de terre, potiron, prune, radis, raisin, rhubarbe, salade, tomate, topinambour",
  "Un métier": "acteur, actrice, agriculteur, architecte, avocat, banquier, boucher, boulanger, boulangère, caissier, caissière, charpentier, chauffeur, chirurgien, coiffeur, coiffeuse, comptable, cuisinier, cuisinière, dentiste, éboueur, ébéniste, électricien, enseignant, facteur, factrice, fleuriste, forgeron, garagiste, géomètre, graphiste, horloger, infirmier, infirmière, informaticien, ingénieur, jardinier, journaliste, juge, kinésithérapeute, libraire, luthier, maçon, marin, mécanicien, médecin, menuisier, musicien, notaire, opticien, ostéopathe, ouvrier, pâtissier, peintre, pharmacien, photographe, pilote, plombier, policier, pompier, professeur, psychologue, quincaillier, reporter, sage-femme, secrétaire, serveur, serveuse, soudeur, tailleur, traducteur, vendeur, vendeuse, vétérinaire, vigneron, zoologiste",
  "Un sport": "aïkido, athlétisme, aviron, badminton, baseball, basket, basketball, biathlon, bobsleigh, boxe, canoë, cricket, curling, cyclisme, danse, équitation, escalade, escrime, football, golf, gymnastique, haltérophilie, handball, hockey, judo, karaté, kayak, kitesurf, lutte, marathon, natation, parachutisme, patinage, pelote basque, pétanque, ping-pong, plongée, polo, rallye, randonnée, rugby, skateboard, ski, slalom, snowboard, squash, sumo, surf, taekwondo, tennis, tir à l'arc, triathlon, voile, volley, volleyball, water-polo, windsurf, yoga",
  "Un instrument de musique": "accordéon, banjo, basse, batterie, basson, bongo, castagnettes, clarinette, clavecin, contrebasse, cor, cornemuse, cymbale, djembé, flûte, gong, guitare, harmonica, harpe, hautbois, kazoo, luth, mandoline, maracas, orgue, piano, saxophone, synthétiseur, tambour, tambourin, timbale, triangle, trombone, trompette, tuba, ukulélé, violon, violoncelle, xylophone"
};

// Finale de A à Z : une définition par lettre, plusieurs au choix pour chaque lettre.
const FINALE = {
  A: [["abeille", "elle fait le miel"], ["avalanche", "coulée de neige"], ["aquarium", "bocal pour les poissons"]],
  B: [["boussole", "elle indique le nord"], ["baguette", "pain long et fin"], ["bibliothèque", "on y emprunte des livres"]],
  C: [["calendrier", "il montre les jours de l'année"], ["cerf-volant", "il vole au bout d'un fil"], ["chaussure", "on la lace"]],
  D: [["dictionnaire", "livre des mots et de leur sens"], ["dauphin", "mammifère marin très joueur"], ["dé", "cube à points pour jouer"]],
  E: [["éventail", "on l'agite pour se rafraîchir"], ["escalier", "on le monte marche par marche"], ["écharpe", "on la noue autour du cou"]],
  F: [["fourchette", "couvert à dents"], ["fusée", "elle part dans l'espace"], ["flûte", "instrument à vent percé de trous"]],
  G: [["girafe", "animal au très long cou"], ["glaçon", "cube d'eau gelée"], ["guirlande", "décoration du sapin"]],
  H: [["horloge", "elle donne l'heure"], ["hamac", "lit suspendu"], ["hibou", "oiseau de nuit aux aigrettes"]],
  I: [["igloo", "maison de glace"], ["île", "terre entourée d'eau"], ["imprimante", "elle sort les feuilles de l'ordinateur"]],
  J: [["jumelles", "pour voir de loin"], ["jonquille", "fleur jaune du printemps"], ["jardin", "on y plante des fleurs"]],
  K: [["kiwi", "fruit vert à peau poilue"], ["koala", "il dort dans les eucalyptus"], ["karaté", "art martial japonais"]],
  L: [["lanterne", "lampe qu'on porte à la main"], ["loupe", "elle grossit les objets"], ["lavande", "plante violette de Provence"]],
  M: [["moustique", "il pique la nuit"], ["montgolfière", "ballon à air chaud"], ["marteau", "outil pour planter les clous"]],
  N: [["nuage", "il donne la pluie"], ["noisette", "fruit sec de l'écureuil"], ["navire", "grand bateau"]],
  O: [["orage", "éclairs et tonnerre"], ["oreiller", "on y pose la tête"], ["ordinateur", "machine à clavier et écran"]],
  P: [["parapluie", "il protège de la pluie"], ["phare", "tour lumineuse au bord de la mer"], ["pinceau", "outil du peintre"]],
  Q: [["quiche", "tarte salée aux lardons"], ["queue", "le chien la remue"], ["quille", "on la renverse au bowling"]],
  R: [["radis", "petit légume rouge et piquant"], ["réveil", "il sonne le matin"], ["requin", "poisson aux dents redoutables"]],
  S: [["sablier", "il mesure le temps avec du sable"], ["sapin", "arbre de Noël"], ["savon", "il mousse sous la douche"]],
  T: [["tournevis", "outil pour les vis"], ["tortue", "elle porte sa carapace"], ["trottinette", "planche à deux roues et guidon"]],
  U: [["usine", "on y fabrique des produits"], ["uniforme", "tenue identique pour tous"], ["ukulélé", "petite guitare hawaïenne"]],
  V: [["volcan", "montagne qui crache de la lave"], ["valise", "on y range ses affaires en voyage"], ["vampire", "il boit le sang"]],
  W: [["wagon", "voiture d'un train"], ["week-end", "samedi et dimanche"]],
  Y: [["yaourt", "laitage en pot"], ["yoga", "postures et respiration"]],
  Z: [["zèbre", "cheval rayé"], ["zéro", "le chiffre de rien"], ["zigzag", "ligne qui va de gauche à droite"]]
};

module.exports = { GENRE, EXPR, DICO, ORTHO, DUO, TITRES, TROU, DEMELER, MYSTERE, COMMUN, ALPHA, BAC, FINALE };
