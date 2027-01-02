/* Toque & Forme — Repas (meal prep de la semaine) et Courses
   L'utilisateur choisit autant de plats qu'il veut pour la semaine, l'app les répartit sur 5 jours,
   calcule les quantités pour chaque profil du foyer et remplit la liste de courses.
   Données du foyer (synchronisées) :
     mxmp.<lundi> = { d: [ids des plats], c: 'midi' | 'both', l: soirs légers 'auto' | 'oui' | 'non', who: [ids des profils] }
     mxorg.m = 'grille'                  planning midi et soir (mxmp.<lundi>.g = { l0…l6, d0…d6 }), sinon meal prep
     mxnt.<date> = 'texte'               note libre d'un jour du planning (anniversaire, sortie…)
     mxnr.<id> = 1 | 0                   nos recettes (plats que le foyer fait souvent)
     mxst.<clé> = { n, g, z }            placard (grammes, frigo / congel / placard)
     mxpl.<id> = { nom, ing: { ingrédient: grammes } }   plats créés par le foyer
     mxp.<profil>.pdj / .col = 'sucre' | 'sale'  petit-déjeuner et collations préférés
     mxpx.<lundi> = [ids]                petits-déjeuners et collations choisis pour la semaine (liste de courses, 7 jours)
     mxp.<profil>.nogo / .non / .aime     goûts (régimes, aliments refusés, aliments adorés)
     mxl.<id>     = { n, q }            articles ajoutés à la main
     mxlc.<lundi>.<clé> = 1             articles cochés de la semaine
     mxlx.<lundi>.<clé> = 1             articles des plats retirés de la liste cette semaine */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MM = () => window.MM;
const S = () => MM()?.S || {};
const z = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
const slug = s => String(s).toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

/* Ingrédients : kcal et protéines pour 100 g cru (table Ciqual arrondie), rayon, poids d'une unité si vendu à la pièce */
const ING = {
 'Endives': [17, 1, 'Fruits et légumes'], 'Potiron (butternut)': [40, 1, 'Fruits et légumes'], 'Bœuf à mijoter': [160, 22, 'Boucherie'], 'Poire': [55, 0.4, 'Fruits et légumes'], 'Mangue': [62, 0.7, 'Fruits et légumes'], 'Kiwi': [60, 1.1, 'Fruits et légumes'], 'Orange': [46, 0.9, 'Fruits et légumes'], 'Riz rond': [350, 7, 'Épicerie'], 'Noix de coco râpée': [630, 6, 'Épicerie'],
 'Blanc de poulet': [110, 23, 'Boucherie'], 'Escalope de dinde': [105, 24, 'Boucherie'], 'Bœuf haché 5 %': [125, 21, 'Boucherie'],
 'Pavé de saumon': [200, 20, 'Poissonnerie'], 'Dos de cabillaud': [80, 18, 'Poissonnerie'], 'Thon au naturel': [116, 26, 'Épicerie'],
 'Œufs': [140, 12.5, 'Frais', 60], 'Yaourt grec 0 %': [60, 10, 'Frais'], 'Crème légère 15 %': [160, 3, 'Frais'], 'Fromage râpé': [380, 27, 'Frais'], 'Feta': [265, 14, 'Frais'],
 'Riz basmati': [350, 8, 'Épicerie'], 'Pâtes': [355, 12.5, 'Épicerie'], 'Quinoa': [360, 14, 'Épicerie'], 'Lentilles corail': [340, 24, 'Épicerie'],
 'Pois chiches (conserve)': [120, 7, 'Épicerie'], 'Haricots rouges (conserve)': [115, 8.5, 'Épicerie'], 'Tomates concassées': [25, 1.2, 'Épicerie'],
 'Lait de coco léger': [70, 0.7, 'Épicerie'], 'Sauce soja': [50, 8, 'Épicerie'], 'Huile d’olive': [900, 0, 'Épicerie'], 'Tortillas de blé': [300, 8.5, 'Épicerie', 60],
 'Pommes de terre': [77, 2, 'Fruits et légumes'], 'Patates douces': [86, 1.6, 'Fruits et légumes'], 'Brocoli': [34, 2.8, 'Fruits et légumes'],
 'Courgettes': [17, 1.2, 'Fruits et légumes'], 'Poivrons': [26, 1, 'Fruits et légumes'], 'Oignons': [40, 1.1, 'Fruits et légumes'],
 'Carottes': [41, 0.9, 'Fruits et légumes'], 'Haricots verts': [31, 1.8, 'Fruits et légumes'], 'Épinards': [23, 2.9, 'Fruits et légumes'],
 'Filet mignon de porc': [120, 22, 'Boucherie'], 'Crevettes décortiquées': [80, 18, 'Poissonnerie'], 'Jambon blanc': [110, 21, 'Frais'],
 'Mozzarella light': [165, 20, 'Frais'], 'Fromage blanc 0 %': [47, 7.5, 'Frais'], 'Semoule': [355, 12, 'Épicerie'], 'Pesto': [450, 5, 'Épicerie'],
 'Moutarde': [150, 7, 'Épicerie'], 'Maïs (conserve)': [80, 2.5, 'Épicerie'], 'Pain de mie complet': [250, 9, 'Épicerie'],
 'Bacon 3 %': [115, 22, 'Frais'], 'Allumettes de jambon': [115, 20, 'Frais'], 'Blanc de dinde (tranches)': [105, 22, 'Frais'],
 'Crème légère 7 %': [85, 3, 'Frais'], 'Pain de campagne': [250, 9, 'Épicerie'],
 'Bœuf émincé': [130, 22, 'Boucherie'], 'Haché de poulet': [140, 20, 'Boucherie'], 'Haché de porc': [215, 18, 'Boucherie'], 'Haché végétal (soja)': [190, 18, 'Frais'],
 'Tofu ferme': [145, 14, 'Frais'], 'Lentilles vertes': [330, 24, 'Épicerie'], 'Champignons de Paris': [22, 3, 'Fruits et légumes'], 'Aubergines': [24, 1, 'Fruits et légumes'],
 'Feuilles de lasagne': [355, 12.5, 'Épicerie'], 'Ricotta': [150, 8, 'Frais'], 'Haut de cuisse de poulet': [160, 19, 'Boucherie'], 'Tomates': [20, 0.9, 'Fruits et légumes'],
 'Concombre': [13, 0.6, 'Fruits et légumes'], 'Edamame (surgelés)': [120, 11, 'Frais'], 'Lait demi-écrémé': [46, 3.3, 'Frais'],
 'Cottage cheese': [98, 11, 'Frais'], 'Flocons d’avoine': [370, 13, 'Épicerie'], 'Banane': [90, 1.1, 'Fruits et légumes', 120], 'Gnocchis': [150, 3.5, 'Frais'], 'Miel': [304, 0.3, 'Épicerie'], 'Cornichons': [15, 0.5, 'Épicerie'],
 /* petits-déjeuners et collations */
 'Skyr': [62, 11, 'Frais'], 'Granola': [450, 9, 'Épicerie'], 'Fruits rouges (surgelés)': [45, 1, 'Frais'], 'Pomme': [54, 0.3, 'Fruits et légumes', 150],
 'Amandes': [620, 21, 'Épicerie'], 'Beurre de cacahuète': [600, 25, 'Épicerie'], 'Compote sans sucres ajoutés': [60, 0.3, 'Épicerie', 100], 'Avocat': [160, 2, 'Fruits et légumes', 150],
 'Fromage frais léger': [150, 8, 'Frais'], 'Pain complet': [245, 9, 'Épicerie'], 'Galettes de riz': [380, 8, 'Épicerie', 8], 'Houmous': [300, 7, 'Frais'],
 'Whey (protéine de lait)': [380, 78, 'Épicerie'], 'Emmental': [380, 28, 'Frais'], 'Boisson végétale avoine': [45, 0.5, 'Boissons'], 'Saumon fumé': [180, 22, 'Poissonnerie'], 'Chocolat noir 70 %': [570, 8, 'Épicerie'],
 'Noix': [700, 15, 'Épicerie'], 'Dattes': [280, 2.5, 'Épicerie'], 'Barre protéinée': [360, 30, 'Épicerie', 60], 'Clémentines': [47, 0.9, 'Fruits et légumes', 60],
 /* desserts protéinés */
 'Cacao non sucré': [360, 22, 'Épicerie'], 'Sucre': [400, 0, 'Épicerie'], 'Spéculoos': [485, 5.5, 'Épicerie', 8], 'Mascarpone': [400, 4.5, 'Frais'], 'Blancs d’œufs': [48, 10.5, 'Frais'], 'Pâte à tartiner': [545, 6, 'Épicerie'],
 /* recettes vues sur les réseaux */
 'Fraises': [32, 0.7, 'Fruits et légumes'], 'Crème de pistache': [580, 12, 'Épicerie'], 'Kadaïf (cheveux d’ange)': [320, 9, 'Épicerie'], 'Sauce barbecue': [160, 1, 'Épicerie'],
 /* repas plaisir du week-end */
 'Fromage à raclette': [340, 23, 'Frais'], 'Fromage à fondue (comté, beaufort)': [400, 27, 'Frais'], 'Reblochon': [330, 20, 'Frais', 450], 'Jambon cru': [250, 27, 'Frais'], 'Rosette': [400, 24, 'Frais'],
 'Lardons': [270, 15, 'Frais'], 'Chorizo': [450, 24, 'Frais'], 'Bœuf haché 15 %': [215, 18, 'Boucherie'], 'Cheddar': [400, 25, 'Frais'], 'Mozzarella': [250, 18, 'Frais', 125], 'Parmesan': [390, 33, 'Frais'],
 'Crème fraîche épaisse': [300, 2.4, 'Frais'], 'Beurre': [740, 0.7, 'Frais'], 'Rouleau de pâte à pizza': [270, 7.5, 'Frais', 260], 'Frites surgelées au four': [150, 2.5, 'Frais'],
 'Pain à burger': [280, 9, 'Épicerie', 75], 'Pain pita': [275, 9, 'Épicerie', 70], 'Baguette': [270, 9, 'Épicerie', 250], 'Pain de mie': [270, 8.5, 'Épicerie'], 'Farine': [350, 10, 'Épicerie'], 'Levure chimique': [108, 0.1, 'Épicerie'], 'Maïzena': [365, 0.3, 'Épicerie'], 'Sel': [0, 0, 'Épicerie'],
 'Sauce burger': [450, 1, 'Épicerie'], 'Mayonnaise': [700, 1.5, 'Épicerie'], 'Chips tortilla (nachos)': [490, 7, 'Épicerie'], 'Laitue': [15, 1.3, 'Fruits et légumes'], 'Vin blanc': [70, 0.1, 'Boissons'],
 /* végétal (vegan) et glucides maîtrisés (diabète) */
 'Tofu fumé': [160, 16, 'Frais'], 'Tempeh': [195, 19, 'Frais'], 'Protéines de soja texturées': [345, 50, 'Épicerie'], 'Haricots blancs (conserve)': [100, 7, 'Épicerie'],
 'Pois cassés': [340, 22, 'Épicerie'], 'Riz complet': [355, 7.5, 'Épicerie'], 'Spaghetti complets': [345, 13, 'Épicerie'], 'Boulgour': [345, 12, 'Épicerie'],
 'Chou-fleur': [25, 2, 'Fruits et légumes'], 'Poireaux': [27, 1.5, 'Fruits et légumes'], 'Petits pois (surgelés)': [70, 5.5, 'Frais'],
 'Lait de soja sans sucre': [35, 3.5, 'Boissons'], 'Yaourt au soja nature': [50, 4, 'Frais', 125], 'Graines de chia': [490, 17, 'Épicerie'],
 /* classiques de la maison (repas du soir, plats de famille) */
 'Ravioles': [290, 11, 'Frais'], 'Pilons de poulet': [150, 19, 'Boucherie'], 'Cordon bleu': [230, 14, 'Frais', 100], 'Côtes de porc': [180, 20, 'Boucherie'],
 'Pain naan': [290, 8.5, 'Épicerie', 90], 'Fromage ail et fines herbes': [400, 7, 'Frais'], 'Roquette': [25, 2.6, 'Fruits et légumes'], 'Croûtons': [430, 10, 'Épicerie'],
 'Röstis (surgelés)': [160, 2.5, 'Frais', 75], 'Base de pinsa': [265, 8, 'Épicerie', 230], 'Chapelure': [390, 12, 'Épicerie'],
 /* recettes plaisir */
 'Saucisses de Toulouse': [290, 14, 'Boucherie'], 'Merguez': [300, 15, 'Boucherie'], 'Saucisses de Strasbourg': [280, 12, 'Frais', 50], 'Pain à hot-dog': [290, 9, 'Épicerie', 60],
 'Rouleau de pâte brisée': [400, 6, 'Frais', 230], 'Chèvre (bûche)': [290, 18, 'Frais'],
 /* sans gluten */
 'Pâtes sans gluten': [355, 7, 'Épicerie'], 'Pain sans gluten': [250, 4, 'Épicerie'], 'Sauce soja sans gluten (tamari)': [60, 10, 'Épicerie'], 'Polenta': [350, 8, 'Épicerie'], 'Farine de sarrasin': [340, 12, 'Épicerie']
};
/* Sans gluten : seuls les ingrédients de l'app qu'on connaît comptent (blé, orge, seigle, avoine et produits qui en contiennent souvent sont exclus) ;
   un produit ajouté à la main ou scanné, dont on ne connaît pas la composition, ne passe jamais. */
const GLUTEN = /^(Pâtes$|Spaghetti complets|Semoule|Boulgour|Tortillas de blé|Pain (?!sans gluten)|Baguette|Chapelure|Farine$|Feuilles de lasagne|Gnocchis|Ravioles|Croûtons|Cordon bleu|Base de pinsa|Rouleau de pâte à pizza|Rouleau de pâte brisée|Granola|Spéculoos|Flocons d’avoine|Boisson végétale avoine|Barre protéinée|Sauce soja$|Sauce burger|Haché végétal|Frites surgelées|Röstis|Kadaïf|Sauce barbecue)/;
const SANS_GLUTEN = new Set(Object.keys(ING).filter(n => !GLUTEN.test(n)));
/* Glucides et lipides pour 100 g (même base que ING), et quantité proposée pour une portion de plat (g, libellé) */
const MAC = {
 'Levure chimique': [26.9, 0, 5, ''], 'Maïzena': [90, 0.1, 15, '1 c. à s.'], 'Sel': [0, 0, 1, ''],
 'Endives': [2.4, 0.2, 150, '1 endive'], 'Potiron (butternut)': [8, 0.1, 200, ''], 'Bœuf à mijoter': [0, 8, 130, ''], 'Poire': [12, 0.3, 160, '1 poire'], 'Mangue': [13.5, 0.4, 150, '½ mangue'], 'Kiwi': [11, 0.5, 80, '1 kiwi'], 'Orange': [9, 0.2, 150, '1 orange'], 'Riz rond': [78, 0.7, 60, ''], 'Noix de coco râpée': [7, 62, 15, ''],
 'Blanc de poulet': [0, 1.5, 150, '1 filet'], 'Escalope de dinde': [0, 1.5, 130, '1 escalope'], 'Bœuf haché 5 %': [0, 5, 125, '1 steak'],
 'Pavé de saumon': [0, 13, 125, '1 pavé'], 'Dos de cabillaud': [0, 0.7, 150, '1 dos'], 'Thon au naturel': [0, 1, 100, '1 petite boîte'],
 'Œufs': [0.7, 9.5, 120, '2 œufs'], 'Yaourt grec 0 %': [4, 0.2, 100, ''], 'Crème légère 15 %': [4, 15, 30, '2 c. à s.'], 'Fromage râpé': [0.5, 29, 20, '1 poignée'], 'Feta': [1, 21, 30, ''],
 'Riz basmati': [78, 0.8, 75, ''], 'Pâtes': [71, 1.5, 80, ''], 'Quinoa': [64, 6, 70, ''], 'Lentilles corail': [52, 1.5, 70, ''],
 'Pois chiches (conserve)': [14, 2.5, 120, '½ boîte'], 'Haricots rouges (conserve)': [14, 0.5, 120, '½ boîte'], 'Tomates concassées': [3.5, 0.2, 200, '½ boîte'],
 'Lait de coco léger': [2, 6.5, 100, ''], 'Sauce soja': [5, 0.5, 15, '1 c. à s.'], 'Huile d’olive': [0, 100, 10, '1 c. à s.'], 'Tortillas de blé': [50, 7, 60, '1 tortilla'],
 'Pommes de terre': [16, 0.1, 250, '2 moyennes'], 'Patates douces': [18, 0.1, 200, '1 moyenne'], 'Brocoli': [3, 0.4, 150, ''],
 'Courgettes': [2, 0.3, 200, '1 courgette'], 'Poivrons': [5, 0.2, 100, '½ poivron'], 'Oignons': [7.5, 0.2, 50, '½ oignon'],
 'Carottes': [7.5, 0.2, 100, '1 carotte'], 'Haricots verts': [4, 0.2, 150, ''], 'Épinards': [1, 0.4, 100, ''],
 'Filet mignon de porc': [0, 4, 140, ''], 'Crevettes décortiquées': [0, 1, 120, ''], 'Jambon blanc': [1, 3.5, 80, '2 tranches'],
 'Mozzarella light': [1.5, 9, 60, '½ boule'], 'Fromage blanc 0 %': [4, 0.2, 100, ''], 'Semoule': [72, 1.5, 70, ''], 'Pesto': [5, 45, 20, '1 c. à s.'],
 'Moutarde': [5, 11, 10, '1 c. à c.'], 'Maïs (conserve)': [15, 1.2, 70, ''], 'Pain de mie complet': [42, 4, 50, '2 tranches'],
 'Bacon 3 %': [1, 3, 30, '2 tranches'], 'Allumettes de jambon': [1, 3.5, 50, ''], 'Blanc de dinde (tranches)': [1, 1.5, 40, '1 tranche'],
 'Crème légère 7 %': [4, 7, 30, '2 c. à s.'], 'Pain de campagne': [48, 1.5, 60, '2 tranches'],
 'Bœuf émincé': [0, 4.5, 150, ''], 'Haché de poulet': [0, 6.5, 125, ''], 'Haché de porc': [0, 16, 125, ''], 'Haché végétal (soja)': [6, 9, 125, ''],
 'Tofu ferme': [2, 8.5, 125, ''], 'Lentilles vertes': [48, 1.5, 70, ''], 'Champignons de Paris': [1, 0.3, 100, ''], 'Aubergines': [3, 0.2, 150, '½ aubergine'],
 'Feuilles de lasagne': [70, 1.5, 70, '3 feuilles'], 'Ricotta': [3, 10, 50, ''], 'Haut de cuisse de poulet': [0, 8, 150, '2 hauts'], 'Tomates': [3, 0.2, 120, '1 tomate'],
 'Concombre': [2, 0.1, 100, '⅓ concombre'], 'Edamame (surgelés)': [9, 5, 80, ''], 'Lait demi-écrémé': [4.8, 1.6, 200, '1 verre'], 'Cottage cheese': [3, 4, 100, ''],
 'Flocons d’avoine': [60, 7, 50, ''], 'Banane': [20, 0.3, 120, '1 banane'], 'Gnocchis': [33, 0.3, 150, ''], 'Miel': [80, 0, 10, '1 c. à c.'], 'Cornichons': [2, 0.2, 30, ''],
 'Skyr': [4, 0.2, 150, '1 pot'], 'Granola': [62, 15, 40, ''], 'Fruits rouges (surgelés)': [7, 0.3, 80, ''], 'Pomme': [12, 0.3, 150, '1 pomme'], 'Amandes': [7, 50, 20, '1 poignée'],
 'Beurre de cacahuète': [14, 50, 15, '1 c. à s.'], 'Compote sans sucres ajoutés': [12, 0.2, 100, '1 gourde'], 'Avocat': [2, 15, 80, '½ avocat'], 'Fromage frais léger': [5, 8, 30, ''],
 'Pain complet': [42, 2.5, 60, '2 tranches'], 'Galettes de riz': [80, 3, 20, '2 galettes'], 'Houmous': [13, 22, 40, ''], 'Whey (protéine de lait)': [6, 6, 30, '1 dose'],
 'Emmental': [0.5, 29, 20, ''], 'Boisson végétale avoine': [7, 1.5, 200, '1 verre'], 'Saumon fumé': [0.5, 10, 60, '2 tranches'], 'Chocolat noir 70 %': [33, 42, 20, '2 carrés'],
 'Noix': [7, 65, 15, '1 poignée'], 'Dattes': [65, 0.5, 30, '3 dattes'], 'Barre protéinée': [30, 12, 60, '1 barre'], 'Clémentines': [10, 0.2, 120, '2 clémentines'],
 'Cacao non sucré': [12, 21, 10, '1 c. à s.'], 'Sucre': [100, 0, 10, '2 c. à c.'], 'Spéculoos': [72, 20, 24, '3 biscuits'], 'Mascarpone': [3, 42, 40, ''], 'Blancs d’œufs': [0.8, 0.2, 100, '3 blancs'], 'Pâte à tartiner': [57, 31, 20, '1 c. à s.'],
 'Fraises': [6, 0.3, 150, ''], 'Crème de pistache': [35, 43, 15, '1 c. à s.'], 'Kadaïf (cheveux d’ange)': [65, 2, 20, ''], 'Sauce barbecue': [36, 0.5, 20, '1 c. à s.'],
 'Fromage à raclette': [0.5, 27, 200, ''], 'Fromage à fondue (comté, beaufort)': [0.5, 32, 200, ''], 'Reblochon': [0, 28, 110, '¼ reblochon'], 'Jambon cru': [0.5, 16, 50, '3 tranches'], 'Rosette': [1, 33, 40, '6 tranches'],
 'Lardons': [0.5, 23, 70, ''], 'Chorizo': [2, 38, 40, ''], 'Bœuf haché 15 %': [0, 15, 150, '1 steak'], 'Cheddar': [1.3, 33, 30, '2 tranches'], 'Mozzarella': [1, 19, 125, '1 boule'], 'Parmesan': [0, 28, 20, ''],
 'Crème fraîche épaisse': [3, 30, 30, '2 c. à s.'], 'Beurre': [0.5, 82, 10, ''], 'Rouleau de pâte à pizza': [50, 5, 200, ''], 'Frites surgelées au four': [23, 5.5, 200, ''],
 'Saucisses de Toulouse': [1, 26, 150, '1 à 2 saucisses'], 'Merguez': [1, 27, 100, '2 merguez'], 'Saucisses de Strasbourg': [1.5, 26, 100, '2 saucisses'], 'Pain à hot-dog': [52, 4.5, 60, '1 pain'], 'Rouleau de pâte brisée': [44, 22, 60, ''], 'Chèvre (bûche)': [2, 23, 30, ''], 'Pain à burger': [50, 5, 75, '1 pain'], 'Pain pita': [55, 1.2, 70, '1 pita'], 'Baguette': [55, 1.5, 125, '½ baguette'], 'Pain de mie': [48, 4, 60, '2 tranches'], 'Farine': [73, 1, 10, ''],
 'Sauce burger': [12, 44, 20, '1 c. à s.'], 'Mayonnaise': [1.5, 77, 15, '1 c. à s.'], 'Chips tortilla (nachos)': [60, 24, 80, ''], 'Laitue': [1.5, 0.2, 50, ''], 'Vin blanc': [0.8, 0, 60, ''],
 'Tofu fumé': [2, 9, 100, ''], 'Tempeh': [9, 11, 100, ''], 'Protéines de soja texturées': [30, 1.5, 40, ''], 'Haricots blancs (conserve)': [12, 0.5, 120, '½ boîte'],
 'Pois cassés': [50, 1.5, 70, ''], 'Riz complet': [74, 2.5, 70, ''], 'Spaghetti complets': [64, 2, 80, ''], 'Boulgour': [69, 1.5, 70, ''],
 'Chou-fleur': [2.5, 0.3, 200, ''], 'Poireaux': [4, 0.3, 150, '1 poireau'], 'Petits pois (surgelés)': [9, 0.4, 100, ''],
 'Lait de soja sans sucre': [0.5, 2, 200, '1 verre'], 'Yaourt au soja nature': [2, 2.3, 125, '1 pot'], 'Graines de chia': [8, 31, 15, '1 c. à s.'],
 'Ravioles': [33, 13, 150, '½ paquet'], 'Pilons de poulet': [0, 8, 250, '2 pilons'], 'Cordon bleu': [16, 12, 100, '1 cordon bleu'], 'Côtes de porc': [0, 11, 150, '1 côte'],
 'Pain naan': [48, 7, 90, '1 naan'], 'Fromage ail et fines herbes': [3, 40, 30, '2 c. à s.'], 'Roquette': [2, 0.7, 30, ''], 'Croûtons': [65, 15, 15, ''],
 'Röstis (surgelés)': [22, 6.5, 150, '2 röstis'], 'Base de pinsa': [50, 3, 115, '½ base'], 'Chapelure': [72, 5, 15, ''],
 'Pâtes sans gluten': [78, 1.5, 80, ''], 'Pain sans gluten': [45, 5, 60, '2 tranches'], 'Sauce soja sans gluten (tamari)': [5, 0, 15, '1 c. à s.'], 'Polenta': [75, 1.5, 60, ''], 'Farine de sarrasin': [68, 3, 60, '']
};
/* Régimes devinés depuis les ingrédients.
   Vegan : rien d'origine animale (viande, poisson, œufs, lait et fromages, miel, beurre…).
   Diabète (« glucides maîtrisés ») : glucides connus, 50 g max la portion d'un plat (40 g un petit-déj, 20 g une collation)
   et pas de sucre ajouté. Repères courants des diabétologues ; ça ne remplace pas l'avis du médecin. */
const ANIMAL = /poulet|dinde|boeuf|porc|veau|agneau|jambon|bacon|lardon|chorizo|rosette|saucisse|saumon|cabillaud|thon|crevette|poisson|oeuf|miel|beurre(?! de cacahuete)|whey|yaourt(?! au soja)|skyr|creme|fromage|feta|mozzarella|ricotta|cottage|emmental|parmesan|cheddar|reblochon|raclette|lait(?! de (coco|soja))|mayonnaise|sauce burger|barre proteinee|granola|pain a burger|mascarpone|pate a tartiner|creme de pistache/;
const SUCRE = /barbecue|pistache|miel|(?<!sans )sucre|sirop|confiture|chocolat|dattes|granola|barre proteinee|sauce burger|pate a tartiner/;
const nrmR = t => String(t).toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const glu100 = n => { if (MAC[n]) return MAC[n][0]; try { const v = v100(n); return v ? v[2] : null; } catch { return null; } };
/* féculents à index glycémique haut : pas dans les plats « glucides maîtrisés » */
const IGHAUT = /frites|pain de campagne|pain de mie(?! complet)|baguette|tortillas|gnocchis|galettes de riz|pain a burger|pain a hot.dog|pain pita|pate a pizza|pain sans gluten|polenta/;
function gluOf(ing) { let g = 0; for (const n in ing) { const x = glu100(n); if (x == null) return null; g += x * ing[n] / 100; } return Math.round(g); }
const RAYONS = ['Fruits et légumes', 'Boucherie', 'Poissonnerie', 'Frais', 'Épicerie', 'Boissons', 'Hygiène et entretien', 'Ajouts'];
/* Titres de la liste : la viande, le poisson et le frais sont en « Frigo » ou « Congélo » (le rayon sert encore au prix et au placard) */
const SECTIONS = ['Fruits et légumes', 'Frigo', 'Congélo', 'Épicerie', 'Boissons', 'Hygiène et entretien', 'Ajouts'];
const AU_FRAIS = ['Boucherie', 'Poissonnerie', 'Frais'];
const section = x => { const t = nrm0(x.n), z = detOf(x.n).z, frais = AU_FRAIS.includes(x.r);
 if (frais && z) return z === 'congel' ? 'Congélo' : 'Frigo';
 if (/\b(surgel\w*|congel\w*)\b/.test(t) || (frais && /\b(glaces?|sorbets?|frites?|potatoes|nuggets?|poelee|nems?|samoussas?)\b/.test(t))) return 'Congélo';
 return frais ? 'Frigo' : x.r; };
/* Boissons et produits non alimentaires : rangés à part (liste de courses et placard) */
const HYG = /\b(lessives?|papier (toilette|wc|hygien\w*)|essuie[ -]?(tout|mains?)|sopalin|mouchoirs?|shampo\w*|apres.?shampo\w*|gel douche|dentifrices?|brosses? a dents?|bain de bouche|deodorants?|eponges?|sacs? poubelles?|couches?|lingettes?|nettoyant\w*|javel|liquide vaisselle|produit vaisselle|lave.?vaisselle|pastilles? (lave|vaisselle)|adoucissant\w*|cotons?|coton.?tiges?|rasoirs?|mousse a raser|savons?|litiere|croquettes? (chat|chien)|patee|ampoules?|piles?|serviettes? (hygien\w*|de table|en papier)|tampons?|protege.?slips?|serviettes? periodiques?|creme (mains|visage|hydrat\w*|solaire)|solaire|demaquillant\w*|corporels?|lait corporel|maquillage|vernis|dissolvant|insecticide|desodorisant|desinfect\w*|detartr\w*|degraiss\w*|sacs? (de )?congelation|film alimentaire|papier (aluminium|alu|cuisson)|boites? d.allumettes|bougies?|filtres? a cafe)\b/;
const BOIS = /\b(eau|eaux|cristaline|evian|vittel|volvic|badoit|perrier|jus|nectar|sodas?|cola|coca|pepsi|fanta|orangina|oasis|schweppes|sprite|red ?bull|monster|kombucha|limonade|ice tea|the glace|sirops?|boissons?|smoothies?|bieres?|vins?|champagne|cidre|whisky|rhum|vodka|pastis|aperitif|cafe|capsules?|dosettes?|the|infusions?|tisanes?|lait (d.avoine|d.amande|de soja|de riz))\b/;
/* Mots d'aliment : passent avant hygiène et boissons (« frites allumettes », « mousse au chocolat », « gâteau au café », « eau » dans « pâtes cuisson eau »…) */
const FOOD = /\b(frites?|pommes? de terre|potatoes|chips|chocolat\w*|pizzas?|quiches?|tartes?|gateaux?|biscuits?|cookies?|brioches?|pains?|baguettes?|viennoiseries?|cereales?|muesli|poulet|dinde|boeuf|porc|veau|agneau|jambon|lardons?|saucisses?|saucisson|steaks?|hache|viande|poissons?|saumon|thon|cabillaud|colin|crevettes?|surimi|oeufs?|fromages?|emmental|comte|mozzarella|ricotta|yaourts?|skyr|creme (fraiche|dessert|glacee|liquide|epaisse)|beurre|glaces?|sorbets?|batonnets? glaces?|legumes?|haricots?|petits pois|carottes?|courgettes?|epinards?|brocolis?|salades?|tomates?|fruits?|pommes?|bananes?|compotes?|riz|pates|spaghetti|coquillettes|lentilles|pois chiches|semoule|farine|sucre|confiture|miel|nutella|pate a tartiner|sauce|ketchup|mayonnaise|moutarde|soupes?|veloute|plats? cuisines?|lasagnes?|nuggets?|cordons? bleus?|poelee|nems?|samoussas?)\b/;
const nrm0 = t => String(t || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const famille = n => { const t = nrm0(n).replace(/[^a-z0-9]+/g, ' '); if (/\b(eau de javel|javel)\b/.test(t)) return 'Hygiène et entretien'; if (FOOD.test(t) && !/\b(jus|nectar|smoothie|boisson|sirop|lait (d.avoine|d.amande|de soja|de riz)|capsules?|dosettes?|cafe (moulu|en grains?|soluble))\b/.test(t)) return null; return HYG.test(t) ? 'Hygiène et entretien' : BOIS.test(t) ? 'Boissons' : null; };

/* Rayon d'un article écrit ou dicté : le premier motif reconnu gagne (« bouillon de poulet » est de l'épicerie, pas de la boucherie) */
const RAY_MOTS = [
 ['Épicerie', /\b(soupes?|veloutes?|bouillons?|sauces?|chips|compotes?|conserves?|boites?|biscuits?|biscottes?|gateaux?|cookies?|confitures?|cereales?|muesli|farine|sucre|riz|huiles?|vinaigre|moutarde|ketchup|mayonnaise|miel|semoule|lentilles|pois chiches|haricots (rouges|blancs)|purees?|lentille|chocolats|coulis|concentre|pelees|concassees|nouilles|croutons|chapelure|levure|epices|sel|poivre|pains?|baguettes?|brioches?|sardines?|thon|maquereaux?|pates(?! (feuilletee|brisee|sablee|a pizza|fraiches))|spaghettis?|coquillettes|nutella|pate a tartiner|(?<!mousses? au )chocolat(?! liegeois)|lait (de coco|uht|en poudre))\b/],
 ['Frais', /\b(pates? (feuilletee|brisee|sablee|a pizza|fraiches)|raviolis?|quiches?|pizzas?|cordons? bleus?|nuggets?|surimi|jambon|lardons?|bacon|saucisson|chorizo|rillettes|pate de \w+|pate|foie gras|tofu|houmous|mousses? au chocolat|chocolat liegeois|flans?|liegeois|panna cotta|tiramisu|glaces?|sorbets?|frites?|poelee|nems?|samoussas?)\b/],
 ['Poissonnerie', /\b(poissons?|saumon|cabillaud|colin|merlu|lieu noir|truites?|dorades?|daurades?|soles?|lottes?|crevettes?|gambas|moules|huitres|calamars?|encornets?|saint jacques|st jacques|fruits de mer)\b/],
 ['Boucherie', /\b(viandes?|boeuf|bifte(ck|k)s?|bee?fste(ak|ck)s?|beefteaks?|ste(ak|ck)s?|bavettes?|entrecotes?|rumste(ck|ak)s?|faux filets?|onglets?|rotis?|rosbif|tournedos|paleron|jarrets?|cotes? de (porc|boeuf|veau|agneau)|cotelettes?|escalopes?|poulets?|dindes?|porc|veau|agneau|canard|magrets?|lapin|pintade|gigot|hache|saucisses?|chipolatas?|merguez|boudins?|andouillettes?|filets? mignons?|cuisses?|pilons?|aiguillettes?|brochettes?|paupiettes?|travers)\b/],
 ['Frais', /\b(lait|yaourts?|yogourts?|skyr|fromages?|emmental|comte|gruyere|parmesan|camembert|brie|chevre|feta|mozzarella|ricotta|creme|beurre|margarine|oeufs?|petits suisses)\b/],
 ['Fruits et légumes', /\b(legumes?|fruits?|pommes?|poires?|bananes?|oranges?|citrons?|clementines?|mandarines?|pamplemousses?|kiwis?|fraises?|framboises?|myrtilles|cerises?|abricots?|peches?|nectarines?|prunes?|raisins?|melons?|pasteques?|ananas|mangues?|avocats?|tomates?|carottes?|courgettes?|aubergines?|poivrons?|concombres?|salades?|laitues?|mache|roquette|epinards?|brocolis?|chou|choux|poireaux?|oignons?|echalotes?|ail|champignons?|patates?|radis|betteraves?|endives?|celeri|fenouil|navets?|potiron|courges?|butternut|potimarron|haricots verts|petits pois|asperges?|artichauts?|haricots?|poivres? verts?|persil|basilic|coriandre|menthe|ciboulette|gingembre)\b/],
];
function rayonDe(n) {
 const f = famille(n); if (f) return f;
 const ing = Object.keys(ING).find(k => slug(k) === slug(n)); if (ing) return ING[ing][2];
 const t = nrm0(orthographe(n)).replace(/[^a-z0-9]+/g, ' ');
 return RAY_MOTS.find(([, re]) => re.test(t))?.[0] || 'Ajouts';
}

/* Plats que les enfants mangent volontiers (doux, simples) et plats relevés (pimentés ou très épicés) */
const KIDS = new Set(['carbo', 'ravsteak', 'croquemad', 'fritesjambon', 'pilonfrites', 'patesdinde', 'burgercar', 'gratinlard', 'conchichamp', 'cordonbleu', 'panzerotti', 'pizzanaan', 'pizzamaison', 'rizpoulpoiv', 'patesboursin', 'pdtaccordeon', 'croquettes', 'bolo', 'gratin', 'cabillaud', 'hachis', 'pesto', 'rizsaute', 'thonexpress', 'quesa', 'mignon', 'omejambon', 'croque', 'saumonpates', 'fritesbacon', 'fritessteak', 'pizzawrap', 'pizzapoulet', 'croqtort', 'omedinde', 'burgerbowl', 'cottagepates', 'mielail', 'gnocchis', 'lasagneveg', 'lasagnebol', 'couscous', 'boulettes', 'nouilles', 'tacos', 'smashtacos', 'eggbites']);
const EPICE = new Set(['chili', 'chilisin', 'currythai', 'coreen', 'butterchick', 'tikkachouf', 'shakshuka', 'mafe']);
/* Plats prêts : grammes crus pour UNE portion standard */
const PLATS = [
 ['curry', 'Poulet curry coco et riz', ['viande'], 35, { 'Blanc de poulet': 150, 'Riz basmati': 70, 'Lait de coco léger': 80, 'Oignons': 40, 'Poivrons': 60, 'Huile d’olive': 5 }],
 ['bolo', 'Pâtes bolognaise légère', ['viande', 'pates', 'maison'], 30, { 'Bœuf haché 5 %': 130, 'Pâtes': 80, 'Tomates concassées': 150, 'Oignons': 40, 'Carottes': 50, 'Fromage râpé': 10 }],
 ['chili', 'Chili con carne', ['viande'], 40, { 'Bœuf haché 5 %': 120, 'Haricots rouges (conserve)': 100, 'Riz basmati': 60, 'Tomates concassées': 150, 'Poivrons': 60, 'Oignons': 40 }],
 ['saumon', 'Saumon, riz et brocoli', ['poisson'], 25, { 'Pavé de saumon': 130, 'Riz basmati': 70, 'Brocoli': 150, 'Sauce soja': 10 }],
 ['dinde', 'Dinde, patate douce et haricots verts', ['viande'], 35, { 'Escalope de dinde': 150, 'Patates douces': 250, 'Haricots verts': 150, 'Huile d’olive': 5 }],
 ['dahl', 'Dahl de lentilles corail', ['vege'], 30, { 'Lentilles corail': 80, 'Lait de coco léger': 80, 'Tomates concassées': 150, 'Épinards': 80, 'Oignons': 40, 'Riz basmati': 50 }],
 ['wok', 'Wok de poulet aux légumes', ['viande', 'pates'], 25, { 'Blanc de poulet': 140, 'Pâtes': 70, 'Poivrons': 80, 'Courgettes': 80, 'Carottes': 50, 'Sauce soja': 15, 'Huile d’olive': 5 }],
 ['gratin', 'Gratin de pâtes au thon', ['poisson', 'pates'], 35, { 'Thon au naturel': 120, 'Pâtes': 80, 'Crème légère 15 %': 40, 'Tomates concassées': 100, 'Fromage râpé': 20 }],
 ['cabillaud', 'Cabillaud, écrasé de pommes de terre', ['poisson'], 30, { 'Dos de cabillaud': 180, 'Pommes de terre': 200, 'Haricots verts': 150, 'Huile d’olive': 5 }],
 ['bowl', 'Bowl pois chiches, quinoa et feta', ['vege'], 20, { 'Pois chiches (conserve)': 150, 'Quinoa': 60, 'Feta': 40, 'Courgettes': 100, 'Poivrons': 80, 'Huile d’olive': 5 }],
 ['omelette', 'Omelette aux légumes et pommes de terre', ['vege'], 20, { 'Œufs': 180, 'Courgettes': 100, 'Épinards': 80, 'Fromage râpé': 15, 'Pommes de terre': 150 }],
 ['wraps', 'Wraps poulet et yaourt grec', ['viande', 'maison'], 15, { 'Tortillas de blé': 120, 'Blanc de poulet': 130, 'Yaourt grec 0 %': 50, 'Poivrons': 60, 'Fromage râpé': 15 }],
 ['hachis', 'Hachis parmentier', ['viande'], 45, { 'Bœuf haché 5 %': 120, 'Pommes de terre': 250, 'Carottes': 60, 'Oignons': 30, 'Fromage râpé': 15 }],
 ['soupe', 'Soupe de poulet aux légumes', ['viande'], 35, { 'Blanc de poulet': 120, 'Carottes': 100, 'Courgettes': 100, 'Pommes de terre': 100, 'Oignons': 40, 'Pâtes': 20 }],
 /* Express protéinés : 20 min max, peu de légumes, beaucoup de protéines */
 ['pesto', 'Pâtes au poulet et pesto', ['viande', 'pates'], 20, { 'Blanc de poulet': 160, 'Pâtes': 80, 'Pesto': 15, 'Fromage râpé': 10 }],
 ['rizsaute', 'Riz sauté poulet et œufs', ['viande'], 15, { 'Riz basmati': 70, 'Blanc de poulet': 140, 'Œufs': 60, 'Maïs (conserve)': 40, 'Sauce soja': 10, 'Huile d’olive': 5 }],
 ['bowlboeuf', 'Bowl bœuf haché, riz et œuf', ['viande'], 15, { 'Bœuf haché 5 %': 150, 'Riz basmati': 70, 'Œufs': 60, 'Sauce soja': 10 }],
 ['crevettes', 'Crevettes à l’ail et riz', ['poisson'], 15, { 'Crevettes décortiquées': 200, 'Riz basmati': 70, 'Crème légère 15 %': 30, 'Huile d’olive': 5 }],
 ['thonexpress', 'Pâtes thon tomate express', ['poisson', 'pates'], 15, { 'Thon au naturel': 130, 'Pâtes': 80, 'Tomates concassées': 120, 'Fromage râpé': 10 }],
 ['moutarde', 'Dinde crème moutarde et riz', ['viande'], 20, { 'Escalope de dinde': 160, 'Riz basmati': 70, 'Crème légère 15 %': 40, 'Moutarde': 10 }],
 ['quesa', 'Quesadillas poulet et fromage', ['viande'], 15, { 'Tortillas de blé': 120, 'Blanc de poulet': 130, 'Mozzarella light': 40, 'Maïs (conserve)': 40 }],
 ['semoule', 'Poulet paprika et semoule', ['viande'], 15, { 'Blanc de poulet': 160, 'Semoule': 70, 'Yaourt grec 0 %': 50, 'Huile d’olive': 5 }],
 ['mignon', 'Filet mignon et pommes de terre sautées', ['viande'], 20, { 'Filet mignon de porc': 160, 'Pommes de terre': 220, 'Moutarde': 10, 'Huile d’olive': 5 }],
 ['omejambon', 'Omelette jambon fromage et pain complet', ['viande'], 10, { 'Œufs': 180, 'Jambon blanc': 60, 'Fromage râpé': 15, 'Pain de mie complet': 60 }],
 ['croque', 'Croque protéiné jambon mozzarella', ['viande'], 10, { 'Pain de mie complet': 100, 'Jambon blanc': 80, 'Mozzarella light': 50, 'Fromage blanc 0 %': 40 }],
 ['saumonpates', 'Pâtes au saumon et crème légère', ['poisson', 'pates'], 20, { 'Pavé de saumon': 120, 'Pâtes': 80, 'Crème légère 15 %': 40 }],
 ['semoulevege', 'Semoule pois chiches, œufs et feta', ['vege'], 15, { 'Semoule': 60, 'Pois chiches (conserve)': 120, 'Œufs': 120, 'Feta': 30, 'Huile d’olive': 5 }],
 /* Soirs légers gourmands : moins de 400 kcal, prêts en 20 min max */
 ['fritesbacon', 'Frites au four, bacon et œuf au plat', ['viande', 'soir'], 20, { 'Pommes de terre': 220, 'Bacon 3 %': 60, 'Œufs': 60, 'Huile d’olive': 3 }],
 ['fritessteak', 'Frites au four, steak haché et œuf au plat', ['viande', 'soir'], 20, { 'Pommes de terre': 200, 'Bœuf haché 5 %': 100, 'Œufs': 60, 'Huile d’olive': 3 }],
 ['bruschetta', 'Bruschetta crème, jambon et mozzarella', ['viande', 'soir', 'maison'], 15, { 'Pain de campagne': 80, 'Crème légère 7 %': 40, 'Allumettes de jambon': 60, 'Mozzarella light': 30 }],
 ['bruschthon', 'Bruschetta thon, tomate et mozzarella', ['poisson', 'soir'], 15, { 'Pain de campagne': 80, 'Tomates concassées': 50, 'Thon au naturel': 60, 'Mozzarella light': 30 }],
 ['pizzawrap', 'Pizza wrap jambon et mozzarella', ['viande', 'soir', 'maison'], 15, { 'Tortillas de blé': 60, 'Tomates concassées': 50, 'Allumettes de jambon': 50, 'Mozzarella light': 40 }],
 ['pizzapoulet', 'Pizza wrap poulet et mozzarella', ['viande', 'soir'], 15, { 'Tortillas de blé': 60, 'Tomates concassées': 50, 'Blanc de poulet': 80, 'Mozzarella light': 40 }],
 ['croqtort', 'Croque-tortilla dinde et fromage', ['viande', 'soir'], 10, { 'Tortillas de blé': 60, 'Blanc de dinde (tranches)': 50, 'Mozzarella light': 30, 'Fromage blanc 0 %': 20 }],
 ['omedinde', 'Omelette dinde et fromage, tartine', ['viande', 'soir'], 10, { 'Œufs': 120, 'Blanc de dinde (tranches)': 40, 'Fromage râpé': 10, 'Pain de campagne': 40 }],
 ['patfarcie', 'Patate douce farcie au poulet', ['viande', 'soir'], 20, { 'Patates douces': 200, 'Blanc de poulet': 100, 'Fromage blanc 0 %': 50 }],
 ['cocotte', 'Œufs cocotte à la crème et pain grillé', ['vege', 'soir'], 15, { 'Œufs': 120, 'Crème légère 7 %': 30, 'Fromage râpé': 10, 'Pain de campagne': 50 }],
 /* Soirs rapides et tendance : 5 à 15 min, sans four ni plan de cuisson */
 ['wrapcrisp', 'Wrap croustillant poulet-fromage, à la poêle', ['viande', 'soir', 'tendance'], 10, { 'Tortillas de blé': 60, 'Blanc de poulet': 80, 'Mozzarella light': 30, 'Fromage blanc 0 %': 20 }],
 ['cottagetoast', 'Toast cottage cheese, tomate et œuf', ['vege', 'soir', 'tendance'], 10, { 'Pain complet': 60, 'Cottage cheese': 100, 'Œufs': 60, 'Tomates': 80 }],
 ['girldinner', 'Assiette saumon fumé, houmous et concombre', ['poisson', 'soir', 'tendance'], 5, { 'Saumon fumé': 60, 'Houmous': 50, 'Concombre': 100, 'Galettes de riz': 30 }],
 ['saumonriz', 'Saumon laqué soja-miel, riz et concombre', ['poisson', 'soir', 'tendance'], 15, { 'Pavé de saumon': 120, 'Riz basmati': 50, 'Sauce soja': 10, 'Miel': 5, 'Concombre': 60 }],
 ['rizcrevettes', 'Riz sauté crevettes, œuf et edamame', ['poisson', 'soir', 'tendance'], 15, { 'Crevettes décortiquées': 100, 'Riz basmati': 50, 'Œufs': 60, 'Edamame (surgelés)': 50, 'Sauce soja': 10 }],
 ['eggrollbowl', 'Bol façon nem : porc, carottes et œuf', ['viande', 'soir', 'tendance'], 15, { 'Haché de porc': 100, 'Carottes': 80, 'Oignons': 30, 'Œufs': 60, 'Sauce soja': 10, 'Huile d’olive': 3 }],
 ['omeletteroulee', 'Omelette roulée épinards et feta', ['vege', 'soir'], 10, { 'Œufs': 150, 'Épinards': 80, 'Feta': 30, 'Pain complet': 40 }],
 ['avothon', 'Toast avocat, thon et tomate', ['poisson', 'soir', 'tendance'], 5, { 'Pain complet': 60, 'Avocat': 60, 'Thon au naturel': 60, 'Tomates': 50 }],
 ['quesadilla', 'Quesadilla dinde, poivrons et fromage', ['viande', 'soir', 'tendance'], 12, { 'Tortillas de blé': 60, 'Blanc de dinde (tranches)': 60, 'Poivrons': 60, 'Mozzarella light': 40 }],
 ['crevail', 'Crevettes sautées à l’ail, courgettes et pain', ['poisson', 'soir'], 15, { 'Crevettes décortiquées': 120, 'Courgettes': 200, 'Huile d’olive': 5, 'Pain complet': 40 }],
 ['bowlpoulet', 'Bowl poulet teriyaki, riz et brocoli', ['viande', 'tendance'], 25, { 'Blanc de poulet': 120, 'Riz basmati': 60, 'Brocoli': 120, 'Sauce soja': 12, 'Miel': 6 }],
 ['chiliveg', 'Chili sin carne à la patate douce', ['vege'], 35, { 'Haricots rouges (conserve)': 120, 'Patates douces': 150, 'Tomates concassées': 150, 'Oignons': 40, 'Maïs (conserve)': 40, 'Haché végétal (soja)': 70 }],
 ['pouletquinoa', 'Poulet citronné, quinoa et haricots verts', ['viande'], 30, { 'Blanc de poulet': 130, 'Quinoa': 60, 'Haricots verts': 120, 'Huile d’olive': 5 }],
 ['boulettesdinde', 'Boulettes de poulet, sauce tomate et semoule', ['viande'], 30, { 'Haché de poulet': 130, 'Tomates concassées': 150, 'Semoule': 60, 'Oignons': 30 }],
 ['curryceci', 'Curry de pois chiches, épinards et riz', ['vege'], 30, { 'Pois chiches (conserve)': 150, 'Tofu ferme': 100, 'Épinards': 100, 'Lait de coco léger': 60, 'Riz basmati': 60, 'Oignons': 40 }],
 ['cabillaudbou', 'Cabillaud, tomates et boulgour', ['poisson'], 25, { 'Dos de cabillaud': 140, 'Tomates concassées': 100, 'Boulgour': 60, 'Courgettes': 100 }],
 ['saladepates', 'Salade de pâtes, thon, maïs et tomates', ['poisson', 'tendance'], 15, { 'Pâtes': 70, 'Thon au naturel': 80, 'Maïs (conserve)': 40, 'Tomates': 100, 'Huile d’olive': 5 }],
 ['wrapcrudites', 'Wrap poulet, crudités et houmous', ['viande', 'tendance'], 10, { 'Tortillas de blé': 60, 'Blanc de poulet': 100, 'Houmous': 30, 'Concombre': 60, 'Tomates': 50 }],
 ['gratinchou', 'Gratin de chou-fleur, jambon et fromage blanc', ['viande'], 35, { 'Chou-fleur': 250, 'Jambon blanc': 80, 'Fromage blanc 0 %': 100, 'Fromage râpé': 40, 'Pommes de terre': 150 }],
 ['lentillesoeuf', 'Lentilles aux carottes et œuf mollet', ['vege'], 30, { 'Lentilles vertes': 80, 'Carottes': 100, 'Œufs': 120, 'Oignons': 30 }],
 ['porcpoivrons', 'Porc aux poivrons et riz', ['viande'], 30, { 'Filet mignon de porc': 130, 'Poivrons': 120, 'Riz basmati': 60, 'Sauce soja': 10 }],
 ['bowlsaumon', 'Bowl saumon, avocat et edamame', ['poisson', 'tendance'], 15, { 'Pavé de saumon': 120, 'Riz basmati': 60, 'Avocat': 50, 'Edamame (surgelés)': 50, 'Sauce soja': 8 }],
 ['pateepinards', 'Spaghetti complets, ricotta et épinards', ['vege'], 20, { 'Spaghetti complets': 80, 'Ricotta': 100, 'Œufs': 60, 'Parmesan': 15, 'Épinards': 100 }],
 /* Tendance réseaux : nos versions des formats protéinés qui cartonnent sur TikTok et Insta */
 ['smashtacos', 'Smash tacos au bœuf, sauce burger', ['viande', 'tendance'], 15, { 'Tortillas de blé': 120, 'Bœuf haché 5 %': 130, 'Mozzarella light': 30, 'Fromage blanc 0 %': 40, 'Cornichons': 20 }],
 ['burgerbowl', 'Bowl burger, pommes de terre rôties', ['viande', 'tendance'], 25, { 'Bœuf haché 5 %': 150, 'Pommes de terre': 200, 'Fromage râpé': 15, 'Fromage blanc 0 %': 50, 'Cornichons': 20, 'Huile d’olive': 3 }],
 ['cottagepates', 'Pâtes crémeuses cottage cheese et poulet', ['viande', 'pates', 'tendance'], 20, { 'Pâtes': 80, 'Blanc de poulet': 130, 'Cottage cheese': 100, 'Fromage râpé': 10 }],
 ['cottagewrap', 'Galette cottage-œuf au four, garnie au poulet', ['viande', 'tendance'], 30, { 'Cottage cheese': 150, 'Œufs': 60, 'Blanc de poulet': 100, 'Mozzarella light': 20 }],
 ['coreen', 'Bœuf façon coréenne, riz et œuf', ['viande', 'tendance'], 15, { 'Bœuf haché 5 %': 140, 'Riz basmati': 70, 'Sauce soja': 15, 'Miel': 8, 'Œufs': 60 }],
 ['mielail', 'Poulet miel, ail et soja, riz', ['viande', 'tendance'], 20, { 'Blanc de poulet': 160, 'Riz basmati': 70, 'Miel': 10, 'Sauce soja': 15, 'Huile d’olive': 3 }],
 ['butterchick', 'Butter chicken léger et riz', ['viande', 'tendance'], 25, { 'Blanc de poulet': 160, 'Riz basmati': 70, 'Yaourt grec 0 %': 60, 'Tomates concassées': 100, 'Crème légère 7 %': 30 }],
 ['burrito', 'Burrito bowl au poulet', ['viande', 'tendance'], 20, { 'Blanc de poulet': 140, 'Riz basmati': 60, 'Haricots rouges (conserve)': 80, 'Maïs (conserve)': 40, 'Fromage râpé': 15, 'Yaourt grec 0 %': 30 }],
 ['eggbites', 'Bouchées d’œufs au four, dinde et fromage', ['viande', 'soir', 'tendance'], 25, { 'Œufs': 180, 'Cottage cheese': 60, 'Blanc de dinde (tranches)': 40, 'Fromage râpé': 10 }],
 ['densesalad', 'Salade dense pois chiches, thon et feta', ['poisson', 'tendance'], 10, { 'Pois chiches (conserve)': 150, 'Thon au naturel': 80, 'Feta': 30, 'Huile d’olive': 5 }],
 ['gnocchis', 'Gnocchis poêlés, poulet et crème légère', ['viande', 'tendance'], 15, { 'Gnocchis': 200, 'Blanc de poulet': 130, 'Crème légère 7 %': 40, 'Fromage râpé': 10 }],
 /* Végétariens protéinés */
 ['tofuwok', 'Wok de tofu, brocoli et riz', ['vege'], 20, { 'Tofu ferme': 150, 'Riz basmati': 70, 'Brocoli': 100, 'Carottes': 60, 'Sauce soja': 15, 'Huile d’olive': 5 }],
 ['lentilvert', 'Lentilles vertes, œufs mollets et carottes', ['vege'], 30, { 'Lentilles vertes': 80, 'Œufs': 120, 'Carottes': 100, 'Oignons': 30, 'Moutarde': 5, 'Huile d’olive': 5 }],
 ['lasagneveg', 'Lasagnes ricotta et épinards', ['vege', 'pates'], 50, { 'Feuilles de lasagne': 80, 'Ricotta': 100, 'Épinards': 150, 'Tomates concassées': 150, 'Mozzarella light': 40 }],
 ['currypois', 'Curry de pois chiches et épinards', ['vege'], 25, { 'Pois chiches (conserve)': 200, 'Lait de coco léger': 80, 'Épinards': 100, 'Tomates concassées': 100, 'Yaourt grec 0 %': 80, 'Riz basmati': 50, 'Oignons': 30 }],
 ['shakshuka', 'Shakshuka aux œufs et feta, pain grillé', ['vege'], 25, { 'Œufs': 180, 'Tomates concassées': 200, 'Poivrons': 80, 'Oignons': 40, 'Feta': 30, 'Pain de campagne': 60 }],
 ['clafoutis', 'Clafoutis de courgettes et feta', ['vege', 'soir'], 35, { 'Œufs': 120, 'Courgettes': 200, 'Feta': 40, 'Fromage blanc 0 %': 100, 'Fromage râpé': 15 }],
 /* Poisson */
 ['poke', 'Poke bowl saumon cuit, riz et edamame', ['poisson', 'tendance'], 20, { 'Pavé de saumon': 120, 'Riz basmati': 70, 'Edamame (surgelés)': 60, 'Concombre': 80, 'Sauce soja': 10 }],
 ['cabicurry', 'Cabillaud au curry coco et riz', ['poisson'], 20, { 'Dos de cabillaud': 180, 'Riz basmati': 70, 'Lait de coco léger': 60, 'Courgettes': 100 }],
 ['nicoise', 'Salade niçoise thon, œuf et pommes de terre', ['poisson'], 25, { 'Thon au naturel': 120, 'Œufs': 60, 'Pommes de terre': 200, 'Haricots verts': 100, 'Tomates': 100, 'Huile d’olive': 5 }],
 ['crevpates', 'Pâtes aux crevettes, tomate et ail', ['poisson', 'pates'], 20, { 'Crevettes décortiquées': 150, 'Pâtes': 80, 'Tomates concassées': 150, 'Huile d’olive': 5 }],
 /* Classiques de famille, version protéinée */
 ['basquaise', 'Poulet basquaise et riz', ['viande'], 40, { 'Haut de cuisse de poulet': 180, 'Poivrons': 120, 'Tomates concassées': 150, 'Oignons': 40, 'Riz basmati': 60 }],
 ['couscous', 'Couscous poulet et légumes', ['viande'], 45, { 'Haut de cuisse de poulet': 150, 'Semoule': 60, 'Pois chiches (conserve)': 80, 'Carottes': 80, 'Courgettes': 100, 'Tomates concassées': 80 }],
 ['lasagnebol', 'Lasagnes bolognaise légères', ['viande', 'pates', 'maison'], 60, { 'Feuilles de lasagne': 70, 'Bœuf haché 5 %': 120, 'Tomates concassées': 150, 'Lait demi-écrémé': 100, 'Fromage râpé': 20, 'Oignons': 30 }],
 ['champpoulet', 'Poulet sauce champignons et pâtes', ['viande', 'pates'], 25, { 'Blanc de poulet': 150, 'Champignons de Paris': 120, 'Crème légère 7 %': 50, 'Pâtes': 70, 'Oignons': 30 }],
 ['aubergine', 'Aubergines farcies au bœuf', ['viande'], 45, { 'Aubergines': 250, 'Bœuf haché 5 %': 120, 'Tomates concassées': 100, 'Mozzarella light': 30, 'Semoule': 40 }],
 /* Vegan : 100 % végétal, protéines du soja et des légumineuses */
 ['chilisin', 'Chili sin carne aux protéines de soja', ['vege'], 35, { 'Protéines de soja texturées': 50, 'Haricots rouges (conserve)': 120, 'Riz complet': 60, 'Tomates concassées': 150, 'Poivrons': 80, 'Oignons': 40, 'Huile d’olive': 5 }],
 ['bolosoja', 'Spaghetti bolognaise végétale', ['vege', 'pates'], 30, { 'Protéines de soja texturées': 45, 'Spaghetti complets': 80, 'Tomates concassées': 180, 'Carottes': 60, 'Oignons': 40, 'Huile d’olive': 5 }],
 ['tofucurry', 'Curry de tofu, épinards et riz', ['vege'], 25, { 'Tofu ferme': 150, 'Lait de coco léger': 80, 'Épinards': 100, 'Riz basmati': 50, 'Oignons': 30 }],
 ['tempehbowl', 'Bowl tempeh, quinoa et edamame', ['vege'], 20, { 'Tempeh': 120, 'Quinoa': 60, 'Edamame (surgelés)': 60, 'Carottes': 80, 'Sauce soja': 10, 'Huile d’olive': 5 }],
 ['buddha', 'Buddha bowl pois chiches rôtis, edamame et houmous', ['vege'], 30, { 'Pois chiches (conserve)': 150, 'Patates douces': 200, 'Brocoli': 100, 'Edamame (surgelés)': 80, 'Houmous': 30 }],
 ['blancsragout', 'Haricots blancs à la tomate, tofu fumé et épinards', ['vege'], 25, { 'Haricots blancs (conserve)': 200, 'Tofu fumé': 80, 'Tomates concassées': 150, 'Épinards': 100, 'Oignons': 30, 'Pain complet': 30, 'Huile d’olive': 5 }],
 ['poiscasses', 'Soupe de pois cassés, poireaux et tofu fumé', ['vege'], 40, { 'Pois cassés': 90, 'Tofu fumé': 80, 'Carottes': 100, 'Poireaux': 80, 'Oignons': 40, 'Huile d’olive': 5 }],
 ['tofubrouille', 'Tofu brouillé, champignons et pommes de terre', ['vege', 'soir'], 20, { 'Tofu ferme': 150, 'Champignons de Paris': 100, 'Pommes de terre': 200, 'Épinards': 50, 'Huile d’olive': 5 }],
 ['lenttofu', 'Lentilles vertes, tofu fumé et poireaux', ['vege'], 30, { 'Lentilles vertes': 60, 'Tofu fumé': 100, 'Carottes': 100, 'Poireaux': 80, 'Moutarde': 5, 'Huile d’olive': 5 }],
 ['choufcurry', 'Curry de chou-fleur, pois chiches et tofu', ['vege'], 30, { 'Tofu ferme': 100, 'Chou-fleur': 250, 'Pois chiches (conserve)': 150, 'Lait de coco léger': 80, 'Tomates concassées': 100, 'Oignons': 30 }],
 /* Végétariens, glucides maîtrisés */
 ['frittata', 'Frittata poireaux, petits pois et feta', ['vege', 'soir'], 25, { 'Œufs': 180, 'Poireaux': 100, 'Petits pois (surgelés)': 80, 'Feta': 30, 'Huile d’olive': 3 }],
 ['gratinchouf', 'Gratin de chou-fleur et lentilles', ['vege'], 40, { 'Chou-fleur': 300, 'Lentilles vertes': 50, 'Lait demi-écrémé': 100, 'Fromage râpé': 25 }],
 /* Glucides maîtrisés (diabète) : féculents à index glycémique bas, beaucoup de légumes, des protéines */
 ['saumonlent', 'Saumon, lentilles vertes et poireaux', ['poisson'], 30, { 'Pavé de saumon': 120, 'Lentilles vertes': 60, 'Poireaux': 120, 'Moutarde': 5 }],
 ['poulblancs', 'Poulet, haricots blancs et haricots verts', ['viande'], 25, { 'Blanc de poulet': 150, 'Haricots blancs (conserve)': 120, 'Haricots verts': 150, 'Huile d’olive': 5 }],
 ['dindeboulg', 'Dinde aux légumes du soleil et boulgour', ['viande'], 30, { 'Escalope de dinde': 150, 'Boulgour': 50, 'Courgettes': 150, 'Poivrons': 80, 'Tomates concassées': 100, 'Huile d’olive': 5 }],
 ['cabichouf', 'Cabillaud, purée de chou-fleur et brocoli', ['poisson', 'soir'], 25, { 'Dos de cabillaud': 180, 'Chou-fleur': 250, 'Brocoli': 120, 'Huile d’olive': 5 }],
 ['boeufcomplet', 'Bœuf sauté aux légumes et riz complet', ['viande'], 25, { 'Bœuf haché 5 %': 130, 'Riz complet': 45, 'Haricots verts': 150, 'Carottes': 80, 'Sauce soja': 10 }],
 ['tikkachouf', 'Poulet tikka et riz de chou-fleur', ['viande'], 25, { 'Blanc de poulet': 170, 'Chou-fleur': 250, 'Yaourt grec 0 %': 80, 'Tomates concassées': 100, 'Lait de coco léger': 60, 'Oignons': 30, 'Huile d’olive': 5 }],
 /* Viande au choix (poulet, bœuf, porc, dinde…) : {V} {au} {de} sont remplacés par la viande choisie */
 ['fajitas', 'Fajitas {au}, poivrons et oignons', ['viande', 'tendance', 'maison'], 20, { 'Blanc de poulet': 140, 'Tortillas de blé': 120, 'Poivrons': 120, 'Oignons': 50, 'Yaourt grec 0 %': 40, 'Huile d’olive': 5 }],
 ['teriyaki', '{V} teriyaki, riz et brocoli', ['viande', 'tendance'], 20, { 'Blanc de poulet': 150, 'Riz basmati': 70, 'Brocoli': 120, 'Sauce soja': 15, 'Miel': 8 }],
 ['currythai', 'Curry vert {au}, haricots verts et riz', ['viande'], 25, { 'Blanc de poulet': 150, 'Riz basmati': 70, 'Lait de coco léger': 80, 'Haricots verts': 80, 'Courgettes': 80 }],
 ['kebab', 'Assiette kebab {au}, frites au four et sauce blanche', ['viande', 'tendance'], 30, { 'Blanc de poulet': 140, 'Pommes de terre': 220, 'Yaourt grec 0 %': 50, 'Tomates': 60, 'Laitue': 30, 'Oignons': 20, 'Huile d’olive': 5 }],
 ['stroganoff', 'Émincé {de} façon stroganoff, champignons et pâtes', ['viande', 'pates'], 25, { 'Bœuf émincé': 150, 'Champignons de Paris': 120, 'Crème légère 7 %': 50, 'Oignons': 40, 'Pâtes': 70 }],
 ['brochettes', 'Brochettes {de}, semoule et légumes grillés', ['viande'], 30, { 'Blanc de poulet': 150, 'Semoule': 70, 'Courgettes': 120, 'Poivrons': 80, 'Yaourt grec 0 %': 40, 'Huile d’olive': 5 }],
 ['boulettes', 'Boulettes {de} sauce tomate et pâtes', ['viande', 'pates'], 35, { 'Bœuf haché 5 %': 130, 'Pâtes': 80, 'Tomates concassées': 150, 'Oignons': 30, 'Parmesan': 10 }],
 ['mafe', 'Mafé {de} et riz', ['viande'], 40, { 'Blanc de poulet': 150, 'Riz basmati': 60, 'Beurre de cacahuète': 15, 'Tomates concassées': 100, 'Carottes': 80, 'Oignons': 30 }],
 ['nouilles', 'Nouilles sautées {au}, légumes croquants', ['viande', 'pates'], 20, { 'Bœuf émincé': 140, 'Pâtes': 70, 'Carottes': 60, 'Poivrons': 60, 'Sauce soja': 15, 'Huile d’olive': 5 }],
 ['tacos', 'Tacos {au}, tomates et maïs', ['viande', 'tendance'], 20, { 'Tortillas de blé': 120, 'Bœuf haché 5 %': 120, 'Maïs (conserve)': 40, 'Tomates': 80, 'Fromage râpé': 15, 'Yaourt grec 0 %': 30 }],
 ['blanquette', 'Blanquette légère {de}, riz', ['viande'], 45, { 'Escalope de dinde': 160, 'Carottes': 100, 'Champignons de Paris': 80, 'Crème légère 7 %': 40, 'Riz basmati': 60 }],
 ['sautethai', 'Sauté {de} au basilic et riz', ['viande'], 15, { 'Haché de porc': 130, 'Riz basmati': 70, 'Haricots verts': 100, 'Sauce soja': 15, 'Œufs': 60 }],
 /* 2026-12-19 : encore plus de plats vegan, végétariens et glucides maîtrisés */
 ['falafel', 'Galettes de pois chiches au four, boulgour et sauce au yaourt de soja', ['vege'], 35, { 'Pois chiches (conserve)': 200, 'Farine': 15, 'Oignons': 20, 'Boulgour': 50, 'Concombre': 100, 'Yaourt au soja nature': 100, 'Huile d’olive': 5 }],
 ['rizchampi', 'Riz complet aux champignons, petits pois et tofu fumé', ['vege'], 35, { 'Riz complet': 60, 'Champignons de Paris': 150, 'Petits pois (surgelés)': 80, 'Tofu fumé': 100, 'Oignons': 30, 'Huile d’olive': 5 }],
 ['soupecorail', 'Soupe de lentilles corail, carotte, coco et tofu', ['vege'], 30, { 'Lentilles corail': 80, 'Carottes': 150, 'Lait de coco léger': 80, 'Tofu ferme': 100, 'Oignons': 30 }],
 ['ratapois', 'Ratatouille, pois chiches et tofu', ['vege'], 40, { 'Courgettes': 150, 'Aubergines': 150, 'Poivrons': 100, 'Tomates concassées': 150, 'Pois chiches (conserve)': 150, 'Tofu ferme': 100, 'Huile d’olive': 5 }],
 ['bolocorail', 'Spaghetti complets, sauce lentilles corail et tomate', ['vege', 'pates'], 25, { 'Spaghetti complets': 70, 'Lentilles corail': 50, 'Protéines de soja texturées': 20, 'Tomates concassées': 200, 'Oignons': 30, 'Huile d’olive': 5 }],
 ['tempehpoele', 'Tempeh sauté, haricots verts et riz complet', ['vege'], 30, { 'Tempeh': 130, 'Haricots verts': 150, 'Riz complet': 40, 'Sauce soja': 10, 'Huile d’olive': 5 }],
 ['choufcac', 'Chou-fleur rôti, pois chiches et tofu fumé, sauce cacahuète', ['vege'], 30, { 'Chou-fleur': 200, 'Pois chiches (conserve)': 120, 'Tofu fumé': 100, 'Beurre de cacahuète': 15, 'Sauce soja': 10 }],
 ['gratincourg', 'Gratin de courgettes, œufs et ricotta', ['vege', 'soir'], 40, { 'Courgettes': 300, 'Œufs': 120, 'Ricotta': 80, 'Fromage râpé': 20 }],
 ['quichesans', 'Quiche sans pâte aux épinards et feta', ['vege'], 40, { 'Œufs': 180, 'Épinards': 200, 'Feta': 40, 'Lait demi-écrémé': 100, 'Fromage râpé': 15 }],
 ['pateschampi', 'Pâtes complètes aux champignons, crème légère et œuf', ['vege', 'pates'], 20, { 'Spaghetti complets': 80, 'Champignons de Paris': 150, 'Crème légère 7 %': 50, 'Œufs': 60, 'Parmesan': 15 }],
 ['quinoavoc', 'Salade de quinoa, œufs mollets et avocat', ['vege'], 20, { 'Quinoa': 60, 'Œufs': 120, 'Avocat': 80, 'Tomates': 120, 'Concombre': 100 }],
 ['poulrata', 'Poulet, ratatouille et lentilles vertes', ['viande'], 40, { 'Blanc de poulet': 150, 'Courgettes': 150, 'Aubergines': 100, 'Poivrons': 80, 'Tomates concassées': 100, 'Lentilles vertes': 40, 'Huile d’olive': 5 }],
 ['thonblancs', 'Salade de thon, haricots blancs et tomates', ['poisson'], 10, { 'Thon au naturel': 120, 'Haricots blancs (conserve)': 150, 'Tomates': 150, 'Oignons': 20, 'Huile d’olive': 10 }],
 ['dindepoireaux', 'Dinde, poireaux à la crème légère et boulgour', ['viande'], 25, { 'Escalope de dinde': 150, 'Poireaux': 200, 'Crème légère 7 %': 40, 'Boulgour': 45 }],
 ['saumonpatate', 'Saumon, patate douce et brocoli', ['poisson'], 30, { 'Pavé de saumon': 120, 'Patates douces': 150, 'Brocoli': 150 }],
 ['boeufchampi', 'Bœuf aux champignons et purée de chou-fleur', ['viande', 'soir'], 25, { 'Bœuf haché 5 %': 130, 'Champignons de Paris': 150, 'Chou-fleur': 250, 'Crème légère 7 %': 30 }],
 ['poulcorail', 'Poulet au curry, lentilles corail et épinards', ['viande'], 25, { 'Blanc de poulet': 130, 'Lentilles corail': 50, 'Épinards': 150, 'Lait de coco léger': 60, 'Oignons': 30 }],
 ['ravsteak', 'Ravioles, steak haché et salade', ['viande', 'maison'], 15, { 'Ravioles': 150, 'Bœuf haché 5 %': 125, 'Laitue': 50, 'Huile d’olive': 5 }],
 ['croquemad', 'Croque-madame et salade', ['viande', 'soir', 'maison'], 15, { 'Pain de mie': 80, 'Jambon blanc': 40, 'Emmental': 25, 'Œufs': 60, 'Laitue': 50, 'Beurre': 5 }],
 ['rizhache', 'Riz, viande hachée et poivrons', ['viande', 'maison'], 25, { 'Riz basmati': 70, 'Bœuf haché 5 %': 130, 'Poivrons': 150, 'Oignons': 30, 'Tomates concassées': 80, 'Huile d’olive': 5 }],
 ['fritesjambon', 'Frites au four, jambon et salade', ['viande', 'soir', 'maison'], 25, { 'Pommes de terre': 250, 'Jambon blanc': 80, 'Laitue': 60, 'Huile d’olive': 8 }],
 ['pilonsalade', 'Pilons de poulet rôtis et salade composée', ['viande', 'maison'], 40, { 'Pilons de poulet': 250, 'Laitue': 60, 'Tomates': 100, 'Concombre': 80, 'Maïs (conserve)': 40, 'Huile d’olive': 8 }],
 ['pilonfrites', 'Pilons de poulet, frites au four et salade', ['viande', 'maison'], 40, { 'Pilons de poulet': 250, 'Pommes de terre': 220, 'Laitue': 50, 'Huile d’olive': 8 }],
 ['patesdinde', 'Pâtes, dinde et champignons à la crème', ['viande', 'pates', 'maison'], 20, { 'Pâtes': 80, 'Escalope de dinde': 130, 'Champignons de Paris': 120, 'Crème légère 7 %': 50, 'Oignons': 20 }],
 ['mignonrata', 'Filet mignon, semoule et ratatouille', ['viande', 'maison'], 40, { 'Filet mignon de porc': 150, 'Semoule': 60, 'Courgettes': 100, 'Aubergines': 100, 'Poivrons': 60, 'Tomates concassées': 100, 'Huile d’olive': 8 }],
 ['burgercar', 'Burger maison et frites de carottes au four', ['viande', 'maison'], 35, { 'Pain à burger': 75, 'Bœuf haché 5 %': 125, 'Cheddar': 20, 'Laitue': 15, 'Tomates': 40, 'Carottes': 200, 'Huile d’olive': 5 }],
 ['gratinlard', 'Gratin de pâtes aux lardons, salade et carottes râpées', ['viande', 'pates', 'maison'], 35, { 'Pâtes': 80, 'Lardons': 60, 'Crème légère 7 %': 60, 'Fromage râpé': 25, 'Laitue': 40, 'Carottes': 80 }],
 ['conchichamp', 'Conchiglie sauce champignons et steak haché', ['viande', 'pates', 'maison'], 25, { 'Pâtes': 90, 'Champignons de Paris': 150, 'Crème légère 7 %': 50, 'Bœuf haché 5 %': 125, 'Oignons': 20 }],
 ['pitas', 'Pitas garnies au poulet et crudités', ['viande', 'soir', 'maison'], 20, { 'Pain pita': 70, 'Blanc de poulet': 120, 'Tomates': 60, 'Concombre': 60, 'Laitue': 30, 'Yaourt grec 0 %': 40 }],
 ['cordonbleu', 'Cordon bleu, pommes de terre rissolées et haricots verts', ['viande', 'soir', 'maison'], 30, { 'Cordon bleu': 100, 'Pommes de terre': 200, 'Haricots verts': 150, 'Huile d’olive': 8 }],
 ['pennemex', 'Penne au bœuf haché façon mexicaine', ['viande', 'pates', 'maison'], 25, { 'Pâtes': 80, 'Bœuf haché 5 %': 120, 'Haricots rouges (conserve)': 60, 'Maïs (conserve)': 40, 'Poivrons': 80, 'Tomates concassées': 100, 'Fromage râpé': 15 }],
 ['porclamelles', 'Côte de porc, pommes de terre en lamelles et salade', ['viande', 'maison'], 45, { 'Côtes de porc': 150, 'Pommes de terre': 250, 'Laitue': 50, 'Huile d’olive': 8 }],
 ['panzerotti', 'Chaussons jambon mozzarella façon panzerotti et salade', ['viande', 'soir', 'maison'], 35, { 'Rouleau de pâte à pizza': 130, 'Jambon blanc': 50, 'Mozzarella': 60, 'Tomates concassées': 40, 'Laitue': 50 }],
 ['taglboeuf', 'Tagliatelles au bœuf à l’italienne', ['viande', 'pates', 'maison'], 25, { 'Pâtes': 85, 'Bœuf émincé': 130, 'Tomates concassées': 120, 'Oignons': 30, 'Parmesan': 10, 'Huile d’olive': 5 }],
 ['caesar', 'Salade César au poulet', ['viande', 'soir', 'maison'], 20, { 'Blanc de poulet': 130, 'Laitue': 120, 'Parmesan': 15, 'Croûtons': 20, 'Yaourt grec 0 %': 30, 'Moutarde': 5 }],
 ['pizzanaan', 'Pizza naan jambon et mozzarella', ['viande', 'soir', 'maison'], 15, { 'Pain naan': 90, 'Tomates concassées': 50, 'Jambon blanc': 50, 'Mozzarella light': 50, 'Laitue': 30 }],
 ['pizzamaison', 'Pizza maison jambon, champignons et salade', ['viande', 'soir', 'maison'], 30, { 'Rouleau de pâte à pizza': 130, 'Tomates concassées': 60, 'Jambon blanc': 50, 'Champignons de Paris': 50, 'Mozzarella light': 60, 'Laitue': 50 }],
 ['rizpoulpoiv', 'Riz, poulet et poivrons', ['viande', 'maison'], 25, { 'Riz basmati': 70, 'Blanc de poulet': 140, 'Poivrons': 150, 'Oignons': 30, 'Sauce soja': 10, 'Huile d’olive': 5 }],
 ['patesboursin', 'Pâtes, poulet et champignons au fromage ail et fines herbes', ['viande', 'pates', 'maison'], 20, { 'Pâtes': 85, 'Blanc de poulet': 120, 'Champignons de Paris': 120, 'Fromage ail et fines herbes': 30 }],
 ['painmozza', 'Pain protéiné à la mozzarella, jambon et salade', ['viande', 'soir', 'maison'], 30, { 'Œufs': 120, 'Mozzarella light': 60, 'Flocons d’avoine': 30, 'Fromage blanc 0 %': 50, 'Jambon blanc': 40, 'Laitue': 40 }],
 ['pinsa', 'Pinsa jambon cru, mozzarella et roquette', ['viande', 'soir', 'maison'], 20, { 'Base de pinsa': 115, 'Tomates concassées': 50, 'Mozzarella': 60, 'Jambon cru': 30, 'Roquette': 20 }],
 ['rosti', 'Röstis, jambon et poêlée crémeuse poivrons-aubergines', ['viande', 'soir', 'maison'], 30, { 'Röstis (surgelés)': 150, 'Jambon blanc': 60, 'Poivrons': 100, 'Aubergines': 120, 'Crème légère 7 %': 40, 'Huile d’olive': 5 }],
 ['patescote', 'Pâtes, côtelette de porc et carottes en lamelles', ['viande', 'pates', 'maison'], 25, { 'Pâtes': 80, 'Côtes de porc': 150, 'Carottes': 150, 'Huile d’olive': 5 }],
 ['pdtaccordeon', 'Pommes de terre accordéon, jambon et mozzarella', ['viande', 'soir', 'maison'], 50, { 'Pommes de terre': 250, 'Jambon blanc': 50, 'Mozzarella': 60, 'Laitue': 40, 'Huile d’olive': 5 }],
 ['carbo', 'Pâtes carbonara', ['viande', 'pates', 'maison'], 20, { 'Pâtes': 90, 'Lardons': 60, 'Œufs': 60, 'Parmesan': 20 }],
 ['croquettes', 'Croquettes de pommes de terre, jambon et mozzarella, salade', ['viande', 'soir', 'maison'], 45, { 'Pommes de terre': 220, 'Jambon blanc': 50, 'Mozzarella': 50, 'Œufs': 30, 'Chapelure': 20, 'Huile d’olive': 10, 'Laitue': 50 }],
 /* Revisites allégées des plats qu’on voit partout */
 ['tacosleger', 'Tacos français allégé, frites au four', ['viande', 'revisite', 'tendance'], 35, { 'Tortillas de blé': 60, 'Blanc de poulet': 130, 'Pommes de terre': 120, 'Fromage blanc 0 %': 60, 'Mozzarella light': 30, 'Moutarde': 5 }],
 ['carbolegere', 'Carbonara légère au bacon', ['viande', 'pates', 'revisite', 'tendance'], 20, { 'Spaghetti complets': 70, 'Bacon 3 %': 80, 'Œufs': 60, 'Fromage blanc 0 %': 60, 'Parmesan': 10 }],
 ['saladeburger', 'Salade façon burger, sauce maison', ['viande', 'revisite', 'tendance'], 15, { 'Bœuf haché 5 %': 140, 'Laitue': 100, 'Tomates': 100, 'Cornichons': 30, 'Oignons': 20, 'Cheddar': 20, 'Fromage blanc 0 %': 60, 'Moutarde': 10, 'Pommes de terre': 150 }],
 ['kebabpita', 'Kebab maison allégé en pita', ['viande', 'revisite', 'tendance'], 20, { 'Pain pita': 70, 'Blanc de poulet': 140, 'Laitue': 50, 'Tomates': 80, 'Oignons': 20, 'Yaourt grec 0 %': 60 }],
 ['pizzaprot', 'Pizza protéinée, pâte au fromage blanc', ['viande', 'revisite', 'tendance'], 30, { 'Farine': 60, 'Fromage blanc 0 %': 80, 'Tomates concassées': 80, 'Jambon blanc': 60, 'Mozzarella light': 50, 'Champignons de Paris': 60 }],
 ['croustypoulet', 'Poulet crousty au four, riz et sauce légère', ['viande', 'revisite', 'tendance'], 30, { 'Blanc de poulet': 140, 'Chapelure': 25, 'Œufs': 30, 'Riz basmati': 50, 'Fromage blanc 0 %': 50, 'Miel': 5, 'Sauce soja': 8, 'Concombre': 80 }],
 ['nuggetsfour', 'Nuggets maison et frites de patate douce', ['viande', 'revisite', 'tendance'], 35, { 'Haché de poulet': 130, 'Chapelure': 20, 'Œufs': 30, 'Patates douces': 200, 'Yaourt grec 0 %': 50, 'Moutarde': 5, 'Haricots verts': 100 }],
 ['maccheese', 'Mac and cheese protéiné', ['vege', 'pates', 'revisite', 'tendance'], 20, { 'Pâtes': 70, 'Cottage cheese': 120, 'Cheddar': 25, 'Lait demi-écrémé': 60, 'Brocoli': 100 }],
 ['lasagnecourg', 'Lasagnes de courgettes au bœuf', ['viande', 'revisite', 'tendance'], 50, { 'Courgettes': 300, 'Bœuf haché 5 %': 130, 'Tomates concassées': 150, 'Oignons': 40, 'Ricotta': 50, 'Mozzarella light': 40 }],
 ['fishchips', 'Fish and chips au four, sauce yaourt', ['poisson', 'revisite', 'tendance'], 35, { 'Dos de cabillaud': 150, 'Chapelure': 25, 'Œufs': 30, 'Pommes de terre': 220, 'Yaourt grec 0 %': 50, 'Cornichons': 20, 'Petits pois (surgelés)': 80 }],
 /* Lot de plats connus : maison, monde, soupes, salades, poisson, végé */
 ['cuisseroti', 'Cuisses de poulet rôties, pommes de terre et carottes', ['viande', 'maison'], 50, { 'Haut de cuisse de poulet': 150, 'Pommes de terre': 200, 'Carottes': 120, 'Oignons': 40, 'Huile d’olive': 5 }],
 ['potaufeu', 'Pot-au-feu léger', ['viande', 'maison'], 90, { 'Bœuf émincé': 150, 'Pommes de terre': 180, 'Carottes': 100, 'Poireaux': 100, 'Oignons': 40, 'Moutarde': 10 }],
 ['porcmoutarde', 'Filet de porc à la moutarde et tagliatelles', ['viande', 'pates'], 25, { 'Filet mignon de porc': 140, 'Pâtes': 75, 'Champignons de Paris': 100, 'Crème légère 7 %': 40, 'Moutarde': 10 }],
 ['parmpatate', 'Parmentier de patate douce au poulet', ['viande', 'maison'], 45, { 'Haché de poulet': 130, 'Patates douces': 250, 'Oignons': 40, 'Carottes': 60, 'Fromage râpé': 15 }],
 ['boeufcarotte', 'Bœuf mijoté aux carottes', ['viande', 'maison'], 75, { 'Bœuf émincé': 150, 'Carottes': 180, 'Oignons': 50, 'Pommes de terre': 180, 'Huile d’olive': 5 }],
 ['quichelor', 'Quiche lorraine légère sans pâte, salade', ['viande', 'maison'], 40, { 'Œufs': 120, 'Allumettes de jambon': 80, 'Crème légère 7 %': 60, 'Lait demi-écrémé': 100, 'Farine': 25, 'Fromage râpé': 15, 'Laitue': 60 }],
 ['tomfarcie', 'Tomates farcies et riz', ['viande', 'maison'], 50, { 'Bœuf haché 5 %': 130, 'Tomates': 300, 'Riz basmati': 55, 'Oignons': 30, 'Chapelure': 10 }],
 ['courgfarcie', 'Courgettes farcies au porc et riz', ['viande', 'maison'], 50, { 'Haché de porc': 110, 'Courgettes': 300, 'Riz basmati': 50, 'Oignons': 30, 'Tomates concassées': 100, 'Fromage râpé': 10 }],
 ['poivfarci', 'Poivrons farcis au bœuf et riz', ['viande', 'maison'], 50, { 'Bœuf haché 5 %': 130, 'Poivrons': 250, 'Riz basmati': 55, 'Tomates concassées': 120, 'Oignons': 30, 'Fromage râpé': 15 }],
 ['gratinpdt', 'Gratin de pommes de terre au jambon', ['viande', 'maison'], 55, { 'Jambon blanc': 120, 'Pommes de terre': 250, 'Lait demi-écrémé': 150, 'Crème légère 7 %': 30, 'Fromage râpé': 20, 'Laitue': 50 }],
 ['paella', 'Paella poulet et crevettes', ['viande', 'tendance'], 40, { 'Blanc de poulet': 90, 'Crevettes décortiquées': 80, 'Riz basmati': 65, 'Poivrons': 80, 'Petits pois (surgelés)': 50, 'Tomates concassées': 80, 'Oignons': 30, 'Huile d’olive': 5 }],
 ['risotto', 'Riz crémeux aux champignons et poulet', ['viande'], 35, { 'Blanc de poulet': 130, 'Riz basmati': 65, 'Champignons de Paris': 150, 'Oignons': 30, 'Parmesan': 15 }],
 ['bibimbap', 'Bibimbap au bœuf', ['viande', 'tendance'], 30, { 'Bœuf émincé': 130, 'Riz basmati': 60, 'Carottes': 70, 'Épinards': 80, 'Concombre': 60, 'Œufs': 60, 'Sauce soja': 15, 'Miel': 5 }],
 ['padthai', 'Nouilles façon pad thaï aux crevettes', ['poisson', 'pates', 'tendance'], 25, { 'Crevettes décortiquées': 130, 'Pâtes': 70, 'Œufs': 60, 'Carottes': 60, 'Oignons': 30, 'Beurre de cacahuète': 10, 'Sauce soja': 15, 'Miel': 5 }],
 ['ramen', 'Ramen maison au poulet et œuf', ['viande', 'pates', 'tendance'], 30, { 'Blanc de poulet': 120, 'Pâtes': 65, 'Œufs': 60, 'Champignons de Paris': 80, 'Épinards': 60, 'Carottes': 50, 'Sauce soja': 15 }],
 ['yakitori', 'Brochettes yakitori, riz et concombre', ['viande', 'tendance'], 30, { 'Blanc de poulet': 160, 'Riz basmati': 65, 'Concombre': 100, 'Poireaux': 60, 'Sauce soja': 20, 'Miel': 10 }],
 ['aigredoux', 'Poulet aigre-doux aux poivrons et riz', ['viande', 'tendance'], 25, { 'Blanc de poulet': 150, 'Riz basmati': 65, 'Poivrons': 120, 'Oignons': 40, 'Tomates concassées': 60, 'Miel': 12, 'Sauce soja': 12 }],
 ['tajine', 'Tajine de poulet aux dattes et semoule', ['viande'], 55, { 'Haut de cuisse de poulet': 150, 'Semoule': 60, 'Carottes': 120, 'Courgettes': 100, 'Oignons': 50, 'Dattes': 25 }],
 ['keftas', 'Keftas de bœuf, semoule et sauce yaourt', ['viande', 'tendance'], 30, { 'Bœuf haché 5 %': 140, 'Semoule': 65, 'Concombre': 80, 'Tomates': 80, 'Yaourt grec 0 %': 60, 'Oignons': 30 }],
 ['moussaka', 'Moussaka légère', ['viande', 'maison'], 60, { 'Bœuf haché 5 %': 130, 'Aubergines': 250, 'Tomates concassées': 150, 'Oignons': 40, 'Fromage blanc 0 %': 80, 'Œufs': 30, 'Fromage râpé': 15, 'Pommes de terre': 100 }],
 ['enchiladas', 'Enchiladas au poulet', ['viande', 'tendance'], 40, { 'Tortillas de blé': 60, 'Blanc de poulet': 130, 'Haricots rouges (conserve)': 80, 'Tomates concassées': 150, 'Poivrons': 60, 'Mozzarella light': 30 }],
 ['chiliblanc', 'Chili blanc au poulet et maïs', ['viande'], 35, { 'Blanc de poulet': 140, 'Haricots blancs (conserve)': 130, 'Maïs (conserve)': 60, 'Oignons': 40, 'Poivrons': 60, 'Yaourt grec 0 %': 40 }],
 ['tandoori', 'Poulet tandoori, riz et raïta', ['viande', 'tendance'], 35, { 'Blanc de poulet': 160, 'Riz basmati': 65, 'Yaourt grec 0 %': 100, 'Concombre': 80, 'Tomates': 80 }],
 ['cantonais', 'Riz cantonais maison', ['viande'], 25, { 'Riz basmati': 70, 'Jambon blanc': 100, 'Œufs': 90, 'Petits pois (surgelés)': 70, 'Carottes': 40, 'Sauce soja': 10, 'Huile d’olive': 5 }],
 ['thaicrev', 'Soupe thaï coco et crevettes', ['poisson', 'tendance'], 25, { 'Crevettes décortiquées': 150, 'Riz basmati': 45, 'Lait de coco léger': 100, 'Champignons de Paris': 80, 'Poivrons': 60, 'Carottes': 50 }],
 ['souplent', 'Soupe de lentilles vertes aux allumettes', ['viande'], 40, { 'Lentilles vertes': 70, 'Allumettes de jambon': 80, 'Carottes': 80, 'Poireaux': 80, 'Oignons': 40 }],
 ['veloutecourg', 'Velouté de courgettes, tartines cottage et jambon', ['viande'], 25, { 'Courgettes': 300, 'Oignons': 40, 'Pain complet': 60, 'Cottage cheese': 100, 'Jambon blanc': 60 }],
 ['souptomate', 'Soupe de tomate et toasts mozzarella', ['vege'], 25, { 'Tomates concassées': 250, 'Oignons': 40, 'Haricots blancs (conserve)': 80, 'Pain complet': 60, 'Mozzarella light': 70 }],
 ['minestrone', 'Minestrone au poulet', ['viande', 'maison'], 40, { 'Blanc de poulet': 110, 'Pâtes': 35, 'Haricots blancs (conserve)': 80, 'Courgettes': 100, 'Carottes': 80, 'Tomates concassées': 100, 'Parmesan': 10 }],
 ['salcrev', 'Salade crevettes, avocat et quinoa', ['poisson', 'tendance'], 20, { 'Crevettes décortiquées': 140, 'Quinoa': 55, 'Avocat': 60, 'Concombre': 100, 'Tomates': 80, 'Huile d’olive': 5 }],
 ['sallent', 'Salade de lentilles, feta et œuf', ['vege'], 35, { 'Lentilles vertes': 70, 'Feta': 35, 'Œufs': 60, 'Tomates': 100, 'Carottes': 60, 'Huile d’olive': 5, 'Moutarde': 5 }],
 ['salgrecque', 'Salade grecque au poulet', ['viande'], 20, { 'Blanc de poulet': 140, 'Tomates': 150, 'Concombre': 120, 'Feta': 35, 'Pain complet': 50, 'Huile d’olive': 5 }],
 ['taboule', 'Taboulé au thon et pois chiches', ['poisson', 'maison'], 20, { 'Semoule': 60, 'Thon au naturel': 100, 'Pois chiches (conserve)': 60, 'Tomates': 120, 'Concombre': 80, 'Huile d’olive': 5 }],
 ['salpdt', 'Salade de pommes de terre, saumon fumé et œuf', ['poisson'], 30, { 'Pommes de terre': 220, 'Saumon fumé': 80, 'Œufs': 60, 'Concombre': 80, 'Yaourt grec 0 %': 50, 'Moutarde': 5 }],
 ['cabprovence', 'Cabillaud à la provençale et riz', ['poisson', 'maison'], 30, { 'Dos de cabillaud': 180, 'Riz basmati': 65, 'Tomates concassées': 150, 'Poivrons': 80, 'Oignons': 40, 'Huile d’olive': 5 }],
 ['papillote', 'Saumon en papillote, courgettes et pommes de terre', ['poisson'], 35, { 'Pavé de saumon': 125, 'Courgettes': 150, 'Pommes de terre': 200, 'Tomates': 60 }],
 ['parmpoisson', 'Parmentier de cabillaud aux poireaux', ['poisson', 'maison'], 45, { 'Dos de cabillaud': 170, 'Pommes de terre': 250, 'Poireaux': 120, 'Lait demi-écrémé': 80, 'Fromage râpé': 15 }],
 ['cabpesto', 'Cabillaud en croûte de pesto, haricots verts et semoule', ['poisson'], 30, { 'Dos de cabillaud': 180, 'Pesto': 15, 'Chapelure': 15, 'Haricots verts': 150, 'Semoule': 55 }],
 ['saumnouil', 'Nouilles au saumon teriyaki', ['poisson', 'pates', 'tendance'], 20, { 'Pavé de saumon': 120, 'Pâtes': 70, 'Brocoli': 120, 'Sauce soja': 15, 'Miel': 8 }],
 ['currycrev', 'Curry de crevettes coco et riz', ['poisson', 'tendance'], 25, { 'Crevettes décortiquées': 160, 'Riz basmati': 65, 'Lait de coco léger': 80, 'Tomates concassées': 100, 'Oignons': 40, 'Épinards': 80 }],
 ['wrapfume', 'Wrap saumon fumé, cottage et roquette', ['poisson', 'tendance'], 10, { 'Tortillas de blé': 60, 'Saumon fumé': 80, 'Cottage cheese': 100, 'Roquette': 30, 'Concombre': 60 }],
 ['gnocchiep', 'Gnocchis épinards et ricotta', ['vege'], 20, { 'Gnocchis': 180, 'Épinards': 150, 'Ricotta': 80, 'Cottage cheese': 80, 'Parmesan': 15 }],
 ['tortillaesp', 'Tortilla espagnole et salade de tomates', ['vege', 'maison'], 35, { 'Œufs': 180, 'Pommes de terre': 200, 'Oignons': 60, 'Tomates': 120, 'Huile d’olive': 5, 'Fromage râpé': 15 }],
 ['huevos', 'Huevos rancheros', ['vege', 'tendance'], 20, { 'Tortillas de blé': 60, 'Œufs': 120, 'Haricots rouges (conserve)': 100, 'Tomates concassées': 100, 'Poivrons': 60, 'Feta': 25 }],
 ['pestocourg', 'Pâtes pesto, courgettes et cottage', ['vege', 'pates'], 20, { 'Pâtes': 75, 'Courgettes': 200, 'Cottage cheese': 120, 'Pesto': 15, 'Parmesan': 10 }],
 ['toriyakitofu', 'Tofu laqué, riz et edamame', ['vege', 'tendance'], 25, { 'Tofu ferme': 150, 'Riz basmati': 60, 'Edamame (surgelés)': 80, 'Carottes': 60, 'Sauce soja': 15, 'Miel': 8 }],
 ['poivquinoa', 'Poivrons farcis quinoa, pois chiches et feta', ['vege'], 45, { 'Poivrons': 250, 'Quinoa': 50, 'Pois chiches (conserve)': 130, 'Feta': 40, 'Tomates concassées': 100, 'Oignons': 30 }],
 /* Lot de plats connus : maison, monde, soupes, salades, poisson, végé */
 ['blanqpoisson', 'Blanquette de poisson aux légumes et riz', ['poisson', 'maison'], 35, { 'Dos de cabillaud': 170, 'Riz basmati': 60, 'Carottes': 100, 'Champignons de Paris': 80, 'Poireaux': 80, 'Crème légère 7 %': 50 }],
 /* 2026-12-22 : sans gluten */
 ['sgbolo', 'Pâtes sans gluten à la bolognaise', ['viande', 'pates'], 30, { 'Pâtes sans gluten': 80, 'Bœuf haché 5 %': 130, 'Tomates concassées': 150, 'Carottes': 50, 'Oignons': 40, 'Parmesan': 10 }],
 ['sgpesto', 'Pâtes sans gluten, poulet et pesto', ['viande', 'pates'], 20, { 'Pâtes sans gluten': 80, 'Blanc de poulet': 160, 'Pesto': 15, 'Tomates': 100 }],
 ['sgsaumon', 'Pâtes sans gluten au saumon et épinards', ['poisson', 'pates'], 20, { 'Pâtes sans gluten': 80, 'Pavé de saumon': 120, 'Épinards': 120, 'Crème légère 7 %': 40 }],
 ['sgpatescorail', 'Pâtes sans gluten, sauce lentilles corail et tomate', ['vege', 'pates'], 30, { 'Pâtes sans gluten': 70, 'Lentilles corail': 60, 'Protéines de soja texturées': 15, 'Tomates concassées': 200, 'Carottes': 60, 'Oignons': 40, 'Huile d’olive': 5 }],
 ['sgpolentaboeuf', 'Polenta crémeuse, bœuf et champignons', ['viande'], 30, { 'Polenta': 60, 'Bœuf haché 5 %': 130, 'Champignons de Paris': 150, 'Tomates concassées': 100, 'Parmesan': 10 }],
 ['sgpolentacrev', 'Polenta, crevettes à l’ail et courgettes', ['poisson'], 20, { 'Polenta': 60, 'Crevettes décortiquées': 180, 'Courgettes': 200, 'Huile d’olive': 5, 'Parmesan': 10 }],
 ['sgpolentaratat', 'Polenta, ratatouille et œufs', ['vege'], 40, { 'Polenta': 50, 'Courgettes': 120, 'Aubergines': 100, 'Poivrons': 80, 'Tomates concassées': 120, 'Œufs': 120, 'Parmesan': 10, 'Huile d’olive': 5 }],
 ['sgwok', 'Wok de poulet, brocoli et tamari', ['viande'], 20, { 'Blanc de poulet': 150, 'Riz basmati': 65, 'Brocoli': 150, 'Carottes': 60, 'Sauce soja sans gluten (tamari)': 15, 'Huile d’olive': 5 }],
 ['sgtofu', 'Tofu sauté au tamari, légumes et riz complet', ['vege'], 30, { 'Tofu ferme': 150, 'Riz complet': 55, 'Haricots verts': 150, 'Poivrons': 80, 'Sauce soja sans gluten (tamari)': 15, 'Huile d’olive': 5 }],
 ['sgquinoachili', 'Chili de quinoa aux haricots rouges', ['vege'], 30, { 'Quinoa': 50, 'Haricots rouges (conserve)': 180, 'Maïs (conserve)': 40, 'Tomates concassées': 180, 'Poivrons': 80, 'Oignons': 40, 'Huile d’olive': 5 }],
 ['sggalette', 'Galettes de sarrasin, jambon, œuf et fromage', ['viande'], 25, { 'Farine de sarrasin': 60, 'Œufs': 120, 'Jambon blanc': 60, 'Fromage râpé': 25, 'Laitue': 80 }]
].map(([id, nom, tags, min, ing]) => mkPlat(id, nom, tags, min, ing));
function mkPlat(id, nom, tags, min, ing, lim = 50) {
 let kcal = 0, p = 0; for (const n in ing) { if (!ING[n]) continue; kcal += ING[n][0] * ing[n] / 100; p += ING[n][1] * ing[n] / 100; }
 kcal = Math.round(kcal); p = Math.round(p);
 const t = [...tags]; if (KIDS.has(id)) t.push('enfants'); if (EPICE.has(id)) t.push('epice'); if (kcal < 500) t.push('leger'); if (p >= 40) t.push('prot'); if (min && min <= 20) t.push('rapide');
 const ns = Object.keys(ing).map(nrmR), g = gluOf(ing);
 if (ns.length && !t.includes('viande') && !t.includes('poisson') && !ns.some(x => ANIMAL.test(x))) { if (!t.includes('vege')) t.push('vege'); t.push('vegan'); }
 if (ns.length && g != null && g <= lim && ![nrmR(nom), ...ns].some(x => SUCRE.test(x) || IGHAUT.test(x))) t.push('diab');
 if (ns.length && Object.keys(ing).every(n => SANS_GLUTEN.has(n))) t.push('sg');
 return { id, nom, tags: t, min, ing, kcal, p, g };
}
/* Mes plats : mxpl.<id> = { nom, ing: { ingrédient: grammes pour 1 portion }, min } — kcal et protéines calculées, catégories devinées */
const autoTags = ing => { const n = Object.keys(ing), t = [];
 if (n.some(x => ING[x]?.[2] === 'Boucherie')) t.push('viande'); if (n.some(x => ING[x]?.[2] === 'Poissonnerie' || x === 'Thon au naturel')) t.push('poisson');
 if (!t.length) t.push('vege'); if (n.includes('Pâtes')) t.push('pates'); return t; };
/* Étapes des plats prêts (cuisson pour plusieurs portions, à garder 4 jours au frigo) */
const ETAPES = {
 fajitas: ['Coupe le poulet en lanières, les poivrons et les oignons en fines tranches.', 'Saisis le poulet 6 minutes à feu vif avec 1 c. à c. de paprika et de cumin, retire-le.', 'Dans la même poêle, fais revenir poivrons et oignons 8 minutes, remets le poulet.', 'Mélange le yaourt avec sel, poivre et un peu de citron. Garnis les tortillas au dernier moment.'],
 teriyaki: ['Cuis le riz.', 'Mélange la sauce soja, le miel, 1 gousse d’ail râpée et 3 c. à s. d’eau : c’est la sauce teriyaki.', 'Coupe le poulet en dés, saisis-le 6 minutes, verse la sauce et laisse épaissir 2 minutes.', 'Cuis le brocoli 6 minutes à la vapeur, répartis riz, brocoli et poulet laqué.'],
 currythai: ['Cuis le riz.', 'Fais revenir 1 c. à s. de pâte de curry vert 1 minute, verse le lait de coco.', 'Ajoute le poulet en dés, les haricots verts coupés et les courgettes en demi-rondelles, mijote 10 minutes.', 'Goûte, ajoute un peu de sauce soja si besoin, et répartis avec le riz.'],
 kebab: ['Préchauffe le four à 200 °C. Coupe les pommes de terre en frites, huile et sel, 25 minutes au four.', 'Coupe le poulet en fines lanières, mélange avec cumin, paprika, ail, sel, et saisis 6 à 8 minutes à feu vif.', 'Sauce blanche : yaourt, ail râpé, sel, poivre, un peu de menthe ou de persil.', 'Répartis frites, poulet, tomates, salade et oignon émincé, la sauce à part.'],
 stroganoff: ['Cuis les pâtes.', 'Saisis le bœuf en lanières 2 minutes à feu très vif, retire-le.', 'Fais revenir l’oignon et les champignons émincés 6 minutes avec 1 c. à c. de paprika.', 'Ajoute la crème et 1 c. à c. de moutarde, remets le bœuf 1 minute et mélange avec les pâtes.'],
 brochettes: ['Coupe le poulet en cubes, mélange avec l’huile, paprika, ail, sel, et pique sur des brochettes avec les poivrons.', 'Coupe les courgettes en rondelles. Cuis brochettes et courgettes 12 minutes au four à 220 °C (ou à la poêle-grill).', 'Verse sur la semoule le même volume d’eau bouillante salée, couvre 5 minutes et égraine.', 'Mélange le yaourt avec citron, sel et herbes, et répartis.'],
 boulettes: ['Mélange le bœuf haché avec l’oignon râpé, le parmesan, sel et poivre, forme des boulettes.', 'Dore-les 5 minutes dans une poêle.', 'Verse les tomates concassées, un peu d’origan, couvre et mijote 15 minutes.', 'Cuis les pâtes et répartis avec les boulettes et la sauce.'],
 mafe: ['Fais dorer le poulet en morceaux dans une cocotte, retire-le.', 'Fais revenir l’oignon, ajoute les tomates, les carottes en rondelles et le beurre de cacahuète délayé dans un verre d’eau chaude.', 'Remets le poulet, couvre et mijote 25 minutes en remuant de temps en temps.', 'Cuis le riz et répartis.'],
 nouilles: ['Cuis les nouilles (ou des spaghetti), égoutte et passe sous l’eau froide.', 'Saisis le bœuf en lanières 2 minutes à feu très vif dans l’huile, retire-le.', 'Fais sauter carottes et poivrons en bâtonnets 4 minutes, ils doivent rester croquants.', 'Ajoute nouilles, bœuf et sauce soja, mélange 1 minute à feu vif.'],
 tacos: ['Fais dorer le bœuf haché en l’émiettant avec 1 c. à c. de cumin et de paprika, sel.', 'Coupe les tomates en petits dés, égoutte le maïs.', 'Chauffe les tortillas 30 secondes à la poêle sèche.', 'Garnis au dernier moment : viande, tomates, maïs, fromage, une cuillère de yaourt.'],
 blanquette: ['Coupe la dinde en cubes, les carottes en rondelles.', 'Mets-les dans une cocotte avec 50 cl d’eau et un bouillon, mijote 25 minutes.', 'Ajoute les champignons émincés 10 minutes. Cuis le riz à côté.', 'Hors du feu, ajoute la crème et un peu de citron, mélange et répartis avec le riz.'],
 sautethai: ['Cuis le riz.', 'Fais dorer le porc haché à feu vif avec 2 gousses d’ail et un peu de piment.', 'Ajoute les haricots verts coupés en tronçons et la sauce soja, 5 minutes. Ajoute une poignée de basilic à la fin.', 'Cuis un œuf au plat par portion et pose-le sur le riz et le sauté.'],
 curry: ['Lance le riz dans une grande casserole d’eau salée.', 'Dans une sauteuse, fais revenir l’oignon émincé dans l’huile, puis le poulet en dés 5 minutes.', 'Ajoute les poivrons en lanières et 1 c. à c. de curry, remue 2 minutes.', 'Verse le lait de coco, laisse mijoter 10 minutes à feu doux.', 'Répartis riz et curry dans les boîtes.'],
 bolo: ['Fais revenir l’oignon et la carotte râpée 5 minutes.', 'Ajoute le bœuf haché, fais-le dorer en l’émiettant.', 'Verse les tomates concassées, sale, poivre, laisse mijoter 15 minutes.', 'Cuis les pâtes al dente, égoutte.', 'Mélange pâtes et sauce, parsème de fromage dans chaque boîte.'],
 chili: ['Fais revenir l’oignon et les poivrons en dés.', 'Ajoute le bœuf, fais dorer, puis 1 c. à c. de cumin et un peu de piment.', 'Verse tomates et haricots rouges rincés, mijote 20 minutes.', 'Pendant ce temps, cuis le riz.', 'Répartis riz et chili dans les boîtes.'],
 saumon: ['Cuis le riz.', 'Fais cuire le brocoli 6 minutes à la vapeur ou à l’eau, il doit rester croquant.', 'Saisis les pavés de saumon 4 minutes de chaque côté à la poêle.', 'Mets riz, brocoli et saumon dans les boîtes, un filet de sauce soja.'],
 dinde: ['Préchauffe le four à 200 °C. Coupe les patates douces en cubes, huile et sel, 25 minutes au four.', 'Cuis les haricots verts 8 minutes à l’eau salée.', 'Coupe la dinde en lanières, saisis-la 6 à 8 minutes à la poêle.', 'Répartis le tout dans les boîtes.'],
 dahl: ['Fais revenir l’oignon émincé avec 1 c. à c. de curry et de cumin.', 'Ajoute les lentilles rincées, les tomates et le lait de coco, plus un verre d’eau.', 'Laisse mijoter 20 minutes en remuant, ajoute les épinards à la fin.', 'Cuis le riz et répartis.'],
 wok: ['Cuis les pâtes (nouilles ou spaghetti) et égoutte.', 'Saisis le poulet en lanières à feu vif dans l’huile, 5 minutes.', 'Ajoute poivrons, courgettes et carottes en bâtonnets, 5 minutes.', 'Ajoute les pâtes et la sauce soja, mélange 1 minute.'],
 gratin: ['Préchauffe le four à 200 °C. Cuis les pâtes 2 minutes de moins que indiqué.', 'Mélange pâtes, thon émietté, tomates et crème.', 'Verse dans un plat, couvre de fromage râpé.', '20 minutes au four, puis répartis dans les boîtes.'],
 cabillaud: ['Cuis les pommes de terre épluchées 20 minutes à l’eau salée, écrase-les avec un filet d’huile.', 'Cuis les haricots verts 8 minutes.', 'Fais cuire le cabillaud 10 minutes au four à 180 °C ou à la vapeur.', 'Répartis dans les boîtes.'],
 bowl: ['Cuis le quinoa 12 minutes, égoutte.', 'Fais rôtir courgettes et poivrons en dés 20 minutes au four à 200 °C, ou poêle-les.', 'Rince les pois chiches.', 'Monte les bowls : quinoa, légumes, pois chiches, feta émiettée, un filet d’huile.'],
 omelette: ['Cuis les pommes de terre en rondelles à la poêle 15 minutes.', 'Ajoute courgettes et épinards, 5 minutes.', 'Bats les œufs avec le fromage, sel, poivre, verse sur les légumes.', 'Couvre et cuis 10 minutes à feu doux, coupe en parts.'],
 wraps: ['Coupe le poulet en lanières, saisis-le 6 minutes avec un peu d’épices.', 'Émince les poivrons.', 'Mélange le yaourt grec avec sel, poivre et un peu de citron.', 'Garnis les tortillas au dernier moment : sauce, poulet, poivrons, fromage.'],
 hachis: ['Cuis les pommes de terre 20 minutes et écrase-les en purée.', 'Fais revenir oignon et carotte râpée, puis le bœuf haché.', 'Mets la viande au fond du plat, la purée dessus, le fromage.', '20 minutes au four à 200 °C, puis répartis.'],
 soupe: ['Coupe tous les légumes en dés, le poulet en morceaux.', 'Fais revenir l’oignon, ajoute légumes, poulet et 1,5 l d’eau avec un bouillon.', 'Laisse cuire 25 minutes.', 'Ajoute les petites pâtes 8 minutes avant la fin.'],
 pesto: ['Cuis les pâtes.', 'Pendant ce temps, saisis le poulet en dés 6 à 8 minutes à la poêle, sel et poivre.', 'Égoutte les pâtes, mélange avec le poulet et le pesto.', 'Parsème de fromage râpé et répartis dans les boîtes.'],
 rizsaute: ['Cuis le riz (ou utilise du riz de la veille, c’est encore mieux).', 'Saisis le poulet en dés dans l’huile 6 minutes.', 'Pousse le poulet sur le côté, casse les œufs dans la poêle et brouille-les.', 'Ajoute le riz, le maïs et la sauce soja, fais sauter 3 minutes à feu vif.'],
 bowlboeuf: ['Cuis le riz.', 'Fais dorer le bœuf haché en l’émiettant, ajoute la sauce soja en fin de cuisson.', 'Cuis les œufs 7 minutes dans l’eau bouillante (mollets), écale-les.', 'Monte les bowls : riz, bœuf, œuf coupé en deux.'],
 crevettes: ['Cuis le riz.', 'Fais revenir 2 gousses d’ail hachées dans l’huile 1 minute.', 'Ajoute les crevettes, 3 à 4 minutes jusqu’à ce qu’elles soient roses.', 'Verse la crème, sel, poivre, 1 minute, et sers sur le riz.'],
 thonexpress: ['Cuis les pâtes.', 'Chauffe les tomates concassées avec sel, poivre et un peu d’origan.', 'Ajoute le thon émietté hors du feu.', 'Mélange avec les pâtes et parsème de fromage.'],
 moutarde: ['Cuis le riz.', 'Coupe la dinde en lanières et saisis-la 6 minutes.', 'Ajoute la crème et la moutarde, laisse épaissir 2 minutes à feu doux.', 'Répartis riz et dinde dans les boîtes.'],
 quesa: ['Coupe le poulet en petits dés, saisis-le 6 minutes avec du paprika.', 'Sur une moitié de chaque tortilla : poulet, maïs, mozzarella.', 'Replie et dore 2 minutes de chaque côté à la poêle sèche.', 'Coupe en triangles. Se réchauffe à la poêle ou au four.'],
 semoule: ['Verse sur la semoule le même volume d’eau bouillante salée, couvre 5 minutes et égraine.', 'Coupe le poulet en dés, roule-le dans le paprika, saisis-le 6 à 8 minutes dans l’huile.', 'Mélange le yaourt grec avec sel, poivre et un peu de citron.', 'Répartis semoule, poulet et sauce yaourt.'],
 mignon: ['Coupe les pommes de terre en petits cubes, fais-les sauter 15 minutes à la poêle avec l’huile.', 'Coupe le filet mignon en médaillons, saisis 3 minutes de chaque côté.', 'Badigeonne de moutarde en fin de cuisson.', 'Répartis dans les boîtes.'],
 omejambon: ['Bats les œufs avec sel et poivre.', 'Verse dans une poêle chaude, ajoute le jambon en morceaux et le fromage.', 'Plie l’omelette quand elle est prise, 4 minutes en tout.', 'Sers avec le pain complet grillé.'],
 croque: ['Tartine les tranches de fromage blanc, poivre.', 'Garnis de jambon et de mozzarella, referme.', '5 minutes à la poêle ou 10 minutes au four à 200 °C.', 'Se mange chaud, se garde 2 jours au frigo.'],
 saumonpates: ['Cuis les pâtes.', 'Coupe le saumon en dés, saisis-le 4 minutes à la poêle.', 'Ajoute la crème, sel, poivre et un peu d’aneth ou de citron.', 'Mélange avec les pâtes égouttées.'],
 fritesbacon: ['Préchauffe le four (ou l’air fryer) à 200 °C. Coupe les pommes de terre en frites, mélange avec l’huile et le sel.', '25 minutes au four (15 à l’air fryer), en remuant à mi-cuisson.', 'Dore le bacon 2 minutes à la poêle sèche, puis cuis l’œuf au plat dans la même poêle.', 'Sers aussitôt.'],
 fritessteak: ['Préchauffe le four (ou l’air fryer) à 200 °C. Coupe les pommes de terre en frites, mélange avec l’huile et le sel.', '25 minutes au four (15 à l’air fryer).', 'Cuis le steak haché 3 minutes de chaque côté, puis l’œuf au plat.', 'Sers aussitôt.'],
 wrapcrisp: ['Étale le fromage blanc sur la tortilla, poivre.', 'Sur une moitié : poulet cuit en lamelles et mozzarella, replie.', 'Dore 2 à 3 minutes de chaque côté à la poêle sèche.', 'Coupe en deux.'],
 cottagetoast: ['Fais cuire l’œuf au plat pendant que le pain grille.', 'Tartine le pain de cottage cheese.', 'Ajoute les tomates en rondelles, l’œuf, sel et poivre.'],
 girldinner: ['Étale le houmous dans l’assiette.', 'Ajoute le saumon fumé roulé, le concombre en bâtonnets et les galettes de riz.', 'Un filet de citron, et c’est prêt.'],
 saumonriz: ['Mets le riz à cuire.', 'Mélange soja et miel, enrobe le saumon coupé en dés.', 'Poêle-le 4 à 5 minutes en le retournant, nappe du reste de sauce.', 'Sers avec le riz et le concombre en tranches.'],
 rizcrevettes: ['Utilise du riz déjà cuit (de la veille, c’est mieux).', 'Saisis les crevettes 2 minutes, pousse sur le côté et brouille l’œuf.', 'Ajoute le riz et l’edamame décongelé, 3 minutes à feu vif.', 'Assaisonne de sauce soja.'],
 eggrollbowl: ['Fais revenir l’oignon, puis le porc haché, 5 minutes.', 'Ajoute les carottes râpées et la sauce soja, 4 minutes.', 'Pousse sur le côté et brouille l’œuf dans la poêle.', 'Mélange et sers en bol.'],
 omeletteroulee: ['Fais tomber les épinards 2 minutes à la poêle, mets-les de côté.', 'Verse les œufs battus, laisse prendre à feu doux.', 'Garnis d’épinards et de feta, roule l’omelette.', 'Sers avec le pain grillé.'],
 avothon: ['Écrase l’avocat sur le pain grillé, sel, poivre, citron.', 'Ajoute le thon émietté et les tomates en rondelles.'],
 quesadilla: ['Dispose dinde, poivrons en lamelles et mozzarella sur une moitié de tortilla, replie.', 'Dore 3 minutes de chaque côté à la poêle sèche.', 'Coupe en triangles.'],
 crevail: ['Fais dorer les courgettes en rondelles à l’huile 6 à 7 minutes.', 'Ajoute les crevettes et une gousse d’ail hachée, 3 minutes.', 'Sers avec le pain grillé et un filet de citron.'],
 bowlpoulet: ['Mets le riz à cuire, vapeur le brocoli 6 minutes.', 'Coupe le poulet en dés, fais-le dorer 6 à 7 minutes.', 'Ajoute soja et miel dilués dans un peu d’eau, laisse napper 2 minutes.', 'Monte le bol : riz, poulet, brocoli.'],
 chiliveg: ['Fais revenir l’oignon, ajoute la patate douce en dés, 5 minutes.', 'Verse tomates, haricots rouges, haché végétal et maïs égouttés, une pincée de paprika et de cumin.', 'Laisse mijoter 20 minutes à couvert, jusqu’à ce que la patate douce soit tendre.'],
 pouletquinoa: ['Cuis le quinoa 12 minutes, les haricots verts 8 minutes.', 'Fais dorer le poulet en lamelles à l’huile 8 minutes.', 'Arrose de jus de citron, sel et poivre, sers avec le quinoa et les haricots.'],
 boulettesdinde: ['Mélange le haché avec l’oignon haché, sel, poivre, façonne des boulettes.', 'Dore-les 5 minutes, ajoute la tomate, laisse mijoter 15 minutes.', 'Sers sur la semoule gonflée à l’eau chaude.'],
 curryceci: ['Fais revenir l’oignon avec une cuillère de curry, 3 minutes.', 'Ajoute pois chiches égouttés, tofu en dés et lait de coco, 10 minutes.', 'Ajoute les épinards en fin de cuisson, sers avec le riz.'],
 cabillaudbou: ['Cuis le boulgour 10 minutes dans l’eau salée.', 'Fais revenir les courgettes en rondelles, ajoute la tomate.', 'Pose le cabillaud dessus, couvre 8 minutes à feu doux.'],
 saladepates: ['Cuis les pâtes, rince-les à l’eau froide.', 'Mélange avec le thon émietté, le maïs et les tomates en dés.', 'Assaisonne d’huile d’olive, citron, sel et poivre. Se garde 3 jours.'],
 wrapcrudites: ['Étale le houmous sur la tortilla.', 'Ajoute poulet cuit en lamelles, concombre et tomate.', 'Roule serré et coupe en deux.'],
 gratinchou: ['Cuis le chou-fleur en petits bouquets 8 minutes à la vapeur.', 'Mélange avec le jambon en morceaux et le fromage blanc, sel, poivre, muscade.', 'Couvre de fromage râpé, gratine 15 minutes à 200 °C.'],
 lentillesoeuf: ['Cuis les lentilles 20 minutes avec les carottes en dés et l’oignon.', 'Plonge les œufs 6 minutes dans l’eau bouillante, écale-les.', 'Sers les lentilles surmontées des œufs coupés en deux.'],
 porcpoivrons: ['Cuis le riz. Coupe le porc en lamelles et les poivrons en bandes.', 'Saisis le porc 4 minutes, ajoute les poivrons, 6 minutes.', 'Assaisonne de sauce soja, sers sur le riz.'],
 bowlsaumon: ['Cuis le riz, décongèle l’edamame à l’eau chaude.', 'Poêle le saumon 3 minutes de chaque côté, émiette-le.', 'Monte le bol avec l’avocat en tranches, un filet de soja.'],
 pateepinards: ['Cuis les spaghetti, ajoute les épinards 1 minute avant la fin.', 'Égoutte en gardant un peu d’eau, mélange avec la ricotta, l’œuf battu et le parmesan hors du feu, poivre.', 'Sers avec un filet d’huile d’olive.'],
 bruschetta: ['Préchauffe le four à 220 °C.', 'Coupe le pain en tranches, tartine de crème, poivre.', 'Ajoute les allumettes de jambon et la mozzarella râpée.', '8 à 10 minutes au four, jusqu’à ce que ça gratine.'],
 bruschthon: ['Préchauffe le four à 220 °C.', 'Tartine le pain de tomates concassées, sel, origan.', 'Ajoute le thon émietté et la mozzarella.', '8 à 10 minutes au four.'],
 pizzawrap: ['Préchauffe le four à 220 °C (ou une grande poêle).', 'Étale la tomate sur la tortilla, ajoute le jambon et la mozzarella, un peu d’origan.', '6 à 8 minutes au four, ou 5 minutes à la poêle couverte.', 'Coupe en parts.'],
 pizzapoulet: ['Coupe le poulet en petits dés et saisis-le 5 minutes.', 'Étale la tomate sur la tortilla, ajoute le poulet et la mozzarella, un peu d’origan.', '6 à 8 minutes au four à 220 °C, ou 5 minutes à la poêle couverte.', 'Coupe en parts.'],
 croqtort: ['Tartine la tortilla de fromage blanc, poivre.', 'Sur une moitié : dinde et mozzarella, replie.', 'Dore 2 à 3 minutes de chaque côté à la poêle sèche.', 'Coupe en deux.'],
 omedinde: ['Bats les œufs avec sel et poivre.', 'Verse dans une poêle chaude, ajoute la dinde en lanières et le fromage.', 'Plie l’omelette quand elle est prise.', 'Sers avec la tartine grillée.'],
 patfarcie: ['Pique la patate douce, 8 à 10 minutes au micro-ondes (ou 45 minutes au four).', 'Saisis le poulet en dés 6 minutes avec paprika, sel, poivre.', 'Ouvre la patate, écrase un peu la chair, garnis de poulet.', 'Ajoute le fromage blanc et un peu de ciboulette.'],
 cocotte: ['Préchauffe le four à 180 °C.', 'Dans 2 ramequins : 1 cuillère de crème, 1 œuf, le fromage, sel, poivre.', '10 à 12 minutes au four, le jaune reste coulant.', 'Sers avec le pain grillé en mouillettes.'],
 smashtacos: ['Mélange fromage blanc, 1 c. à c. de moutarde, un peu de ketchup et les cornichons hachés : c’est la sauce burger.', 'Étale une fine couche de bœuf haché sur chaque tortilla, sel et poivre.', 'Pose côté viande dans une poêle très chaude, 3 minutes, retourne, ajoute la mozzarella, 1 minute.', 'Plie, nappe de sauce. Se réchauffe à la poêle.'],
 burgerbowl: ['Coupe les pommes de terre en cubes, huile et sel, 25 minutes au four à 200 °C.', 'Fais dorer le bœuf haché en l’émiettant, sel, poivre, paprika.', 'Prépare la sauce : fromage blanc, moutarde, cornichons hachés.', 'Monte les bols : pommes de terre, bœuf, fromage râpé, sauce.'],
 cottagepates: ['Cuis les pâtes.', 'Saisis le poulet en dés 6 à 8 minutes.', 'Mixe le cottage cheese avec un peu d’eau de cuisson, sel, poivre et ail : la sauce devient lisse et crémeuse.', 'Mélange pâtes, sauce et poulet, parsème de fromage.'],
 cottagewrap: ['Préchauffe le four à 200 °C. Mixe le cottage cheese avec l’œuf, sel et épices.', 'Étale finement sur une plaque avec papier cuisson, 25 minutes au four jusqu’à ce que ce soit doré.', 'Pendant ce temps, saisis le poulet en lanières.', 'Garnis la galette de poulet et de mozzarella, roule et coupe.'],
 coreen: ['Cuis le riz.', 'Fais dorer le bœuf haché, ajoute la sauce soja, le miel et un peu d’ail, 2 minutes.', 'Cuis un œuf au plat ou mollet.', 'Sers le bœuf sur le riz, l’œuf dessus, graines de sésame si tu en as.'],
 mielail: ['Cuis le riz.', 'Coupe le poulet en dés, saisis-le dans l’huile 6 minutes.', 'Ajoute 2 gousses d’ail hachées, le miel et la sauce soja, laisse caraméliser 2 minutes.', 'Sers sur le riz.'],
 butterchick: ['Mélange le poulet en dés avec le yaourt et 2 c. à c. d’épices garam masala ou curry, laisse 10 minutes.', 'Cuis le riz.', 'Saisis le poulet 6 minutes, ajoute les tomates, mijote 10 minutes.', 'Ajoute la crème hors du feu et répartis.'],
 burrito: ['Cuis le riz.', 'Saisis le poulet en dés avec cumin et paprika.', 'Rince haricots et maïs, réchauffe-les 2 minutes.', 'Monte les bowls : riz, haricots, maïs, poulet, fromage, une cuillère de yaourt.'],
 eggbites: ['Préchauffe le four à 170 °C.', 'Mixe les œufs avec le cottage cheese, sel et poivre.', 'Répartis dans des moules à muffins avec la dinde en dés et le fromage.', '20 à 25 minutes au four. Se gardent 4 jours au frigo.'],
 densesalad: ['Rince les pois chiches.', 'Émiette le thon, coupe la feta en dés.', 'Mélange tout avec l’huile, du citron, sel, poivre et herbes.', 'Répartis dans les boîtes : se garde 3 jours.'],
 gnocchis: ['Dore les gnocchis 6 à 8 minutes à la poêle avec un filet d’huile.', 'Retire-les, saisis le poulet en dés 6 minutes.', 'Remets les gnocchis, ajoute la crème, sel, poivre, 1 minute.', 'Parsème de fromage et sers.'],
 tofuwok: ['Cuis le riz.', 'Coupe le tofu en cubes, sèche-le dans un torchon, dore-le 8 minutes dans l’huile.', 'Ajoute le brocoli en petits bouquets et les carottes en rondelles fines, 5 minutes à feu vif.', 'Verse la sauce soja, mélange 1 minute et répartis avec le riz.'],
 lentilvert: ['Rince les lentilles, cuis-les 25 minutes dans 3 fois leur volume d’eau avec l’oignon et les carottes en rondelles. Sale à la fin.', 'Cuis les œufs 6 minutes dans l’eau bouillante, passe-les à l’eau froide et écale-les.', 'Mélange moutarde, huile, sel et poivre, verse sur les lentilles égouttées.', 'Répartis lentilles et œufs coupés en deux.'],
 lasagneveg: ['Préchauffe le four à 180 °C. Fais tomber les épinards 3 minutes à la poêle, presse-les.', 'Mélange épinards, ricotta, sel, poivre et muscade.', 'Dans le plat : tomate, feuilles, ricotta-épinards, et recommence. Finis par tomate et mozzarella.', '35 minutes au four, laisse tiédir avant de couper en parts.'],
 currypois: ['Fais revenir l’oignon émincé avec 2 c. à c. de curry.', 'Ajoute les pois chiches rincés, les tomates et le lait de coco, mijote 15 minutes.', 'Ajoute les épinards 2 minutes, puis le yaourt hors du feu.', 'Cuis le riz et répartis.'],
 shakshuka: ['Fais revenir oignon et poivrons émincés 8 minutes dans une grande poêle.', 'Ajoute les tomates, cumin, paprika, sel, mijote 10 minutes.', 'Creuse des puits, casse les œufs dedans, couvre 6 à 8 minutes : le blanc doit être pris.', 'Parsème de feta. Pour les boîtes, cuis les œufs un peu plus. Sers avec le pain grillé.'],
 clafoutis: ['Préchauffe le four à 180 °C. Râpe les courgettes, sale, laisse 10 minutes et presse-les.', 'Bats les œufs avec le fromage blanc, sel, poivre.', 'Ajoute les courgettes et la feta émiettée, verse dans un plat, parsème de fromage râpé.', '30 minutes au four. Se mange chaud ou froid.'],
 poke: ['Cuis le riz, laisse-le tiédir.', 'Cuis le saumon 12 minutes au four à 180 °C, émiette-le.', 'Cuis les edamame 4 minutes à l’eau bouillante, coupe le concombre en dés.', 'Monte les bowls : riz, saumon, edamame, concombre, un filet de sauce soja. Se mange froid.'],
 cabicurry: ['Cuis le riz.', 'Fais revenir les courgettes en dés 5 minutes avec 1 c. à c. de curry.', 'Verse le lait de coco, pose le cabillaud en morceaux dessus, couvre 8 minutes à feu doux.', 'Répartis avec le riz.'],
 nicoise: ['Cuis les pommes de terre 20 minutes, les haricots verts 8 minutes, les œufs 9 minutes.', 'Laisse refroidir, coupe pommes de terre et tomates en morceaux.', 'Ajoute le thon émietté et les œufs en quartiers.', 'Assaisonne avec l’huile, du vinaigre, sel et poivre au moment de manger.'],
 crevpates: ['Cuis les pâtes.', 'Fais revenir 2 gousses d’ail hachées dans l’huile 1 minute.', 'Ajoute les tomates, mijote 8 minutes, puis les crevettes 4 minutes.', 'Mélange avec les pâtes égouttées.'],
 basquaise: ['Fais dorer les hauts de cuisse 5 minutes de chaque côté dans une cocotte.', 'Ajoute oignons et poivrons en lanières, 5 minutes.', 'Verse les tomates, sel, poivre, piment d’Espelette, couvre et mijote 25 minutes.', 'Cuis le riz et répartis.'],
 couscous: ['Dans une grande casserole, fais dorer le poulet en morceaux.', 'Ajoute carottes, courgettes en gros morceaux, tomates, 1 c. à c. de ras el hanout et 1 l d’eau, cuis 30 minutes.', 'Ajoute les pois chiches rincés 5 minutes avant la fin.', 'Prépare la semoule avec le même volume d’eau bouillante salée, couvre 5 minutes, égraine.'],
 lasagnebol: ['Fais revenir l’oignon puis le bœuf, ajoute les tomates, mijote 15 minutes.', 'Fais une béchamel légère : chauffe le lait avec 1 c. à s. de maïzena délayée, remue jusqu’à ce que ça épaississe, sel, muscade.', 'Dans le plat : sauce, feuilles, béchamel, et recommence. Finis par le fromage.', '35 minutes au four à 180 °C, laisse tiédir avant de couper.'],
 champpoulet: ['Cuis les pâtes.', 'Saisis le poulet en dés 6 minutes, retire-le.', 'Dans la même poêle, fais revenir oignon et champignons émincés 6 minutes.', 'Remets le poulet, ajoute la crème, sel, poivre, 2 minutes, et mélange avec les pâtes.'],
 aubergine: ['Préchauffe le four à 200 °C. Coupe les aubergines en deux, creuse-les, 15 minutes au four.', 'Fais revenir le bœuf avec la chair d’aubergine hachée et les tomates, 10 minutes.', 'Cuis la semoule, mélange-en la moitié à la farce.', 'Remplis les aubergines, mozzarella dessus, 15 minutes au four. Sers avec le reste de semoule.'],
 chilisin: ['Réhydrate les protéines de soja 10 minutes dans de l’eau chaude avec un cube de bouillon, égoutte-les bien.', 'Cuis le riz complet (environ 30 minutes).', 'Fais revenir l’oignon et les poivrons dans l’huile, ajoute le soja, 1 c. à c. de cumin et un peu de piment.', 'Verse tomates et haricots rouges rincés, mijote 15 minutes, puis répartis avec le riz.'],
 bolosoja: ['Réhydrate les protéines de soja 10 minutes dans de l’eau chaude avec un bouillon de légumes, égoutte.', 'Fais revenir l’oignon et la carotte râpée 5 minutes dans l’huile.', 'Ajoute le soja et les tomates, sel, poivre, origan, mijote 15 minutes.', 'Cuis les spaghetti complets al dente et mélange avec la sauce.'],
 tofucurry: ['Cuis le riz.', 'Coupe le tofu en cubes, fais-le dorer 8 minutes à la poêle.', 'Ajoute l’oignon émincé et 1 c. à c. de curry, puis le lait de coco, 5 minutes.', 'Ajoute les épinards hors du feu, ils fondent tout seuls, et répartis avec le riz.'],
 tempehbowl: ['Cuis le quinoa 12 minutes, égoutte.', 'Coupe le tempeh en tranches, fais-le dorer 3 minutes de chaque côté avec la sauce soja.', 'Cuis les edamame 5 minutes, râpe les carottes.', 'Monte les bowls : quinoa, tempeh, edamame, carottes, un filet d’huile.'],
 buddha: ['Préchauffe le four à 200 °C. Coupe les patates douces en cubes, ajoute les pois chiches rincés et épongés, paprika, sel.', '25 minutes au four, le brocoli en bouquets les 10 dernières minutes. Cuis les edamame 5 minutes à l’eau.', 'Répartis dans les boîtes et ajoute le houmous au moment de manger.'],
 blancsragout: ['Fais revenir l’oignon dans l’huile avec de l’ail.', 'Ajoute le tofu fumé en dés, les tomates et les haricots blancs rincés, thym, sel, poivre, mijote 15 minutes.', 'Ajoute les épinards à la fin, laisse-les fondre.', 'Répartis et garde le pain grillé à part.'],
 poiscasses: ['Rince les pois cassés.', 'Fais revenir oignon, carottes et poireaux en rondelles dans l’huile 5 minutes.', 'Ajoute les pois cassés et 4 fois leur volume d’eau avec un bouillon, cuis 35 minutes à petit feu.', 'Mixe ou laisse en morceaux, rectifie le sel, puis ajoute le tofu fumé en dés poêlés 3 minutes.'],
 tofubrouille: ['Cuis les pommes de terre en rondelles à la poêle 15 minutes avec l’huile.', 'À côté, fais revenir les champignons émincés 5 minutes.', 'Émiette le tofu à la fourchette, ajoute-le avec 1 pincée de curcuma, sel, poivre, 5 minutes.', 'Ajoute les épinards, mélange avec les pommes de terre.'],
 lenttofu: ['Cuis les lentilles 25 minutes dans l’eau non salée, sale à la fin.', 'Fais revenir les poireaux et les carottes en rondelles 10 minutes dans l’huile.', 'Ajoute le tofu fumé en dés, 3 minutes.', 'Mélange avec les lentilles et la moutarde.'],
 choufcurry: ['Fais revenir l’oignon avec 2 c. à c. de curry.', 'Ajoute le chou-fleur en petits bouquets, le tofu en cubes, les pois chiches rincés, les tomates et le lait de coco.', 'Couvre et laisse cuire 20 minutes, le chou-fleur doit rester un peu ferme.', 'Répartis dans les boîtes.'],
 frittata: ['Préchauffe le four à 180 °C. Fais fondre les poireaux émincés 8 minutes dans l’huile.', 'Ajoute les petits pois, 2 minutes.', 'Bats les œufs, sel, poivre, verse sur les légumes, émiette la feta.', '15 minutes au four, coupe en parts.'],
 gratinchouf: ['Cuis les lentilles 25 minutes et le chou-fleur 8 minutes à l’eau salée.', 'Préchauffe le four à 200 °C.', 'Mets chou-fleur et lentilles dans un plat, verse le lait, sel, poivre, muscade, couvre de fromage.', '20 minutes au four, puis répartis.'],
 saumonlent: ['Cuis les lentilles 25 minutes, sale à la fin.', 'Fais fondre les poireaux émincés 10 minutes avec un fond d’eau.', 'Cuis le saumon 12 minutes au four à 180 °C.', 'Mélange lentilles, poireaux et moutarde, pose le saumon dessus.'],
 poulblancs: ['Cuis les haricots verts 8 minutes à l’eau salée.', 'Saisis le poulet en dés 6 à 8 minutes dans l’huile avec de l’ail et du thym.', 'Ajoute les haricots blancs rincés, 3 minutes pour les chauffer.', 'Répartis avec les haricots verts.'],
 dindeboulg: ['Cuis le boulgour 10 minutes à l’eau salée, égoutte.', 'Fais revenir courgettes et poivrons en dés dans l’huile 8 minutes.', 'Ajoute la dinde en lanières puis les tomates, herbes de Provence, 10 minutes.', 'Répartis avec le boulgour.'],
 cabichouf: ['Cuis le chou-fleur 15 minutes à l’eau salée, écrase-le avec l’huile, sel, poivre.', 'Cuis le brocoli 6 minutes, il doit rester croquant.', 'Cuis le cabillaud 10 minutes au four à 180 °C.', 'Répartis dans les boîtes.'],
 boeufcomplet: ['Cuis le riz complet (environ 30 minutes).', 'Cuis les haricots verts 8 minutes.', 'Fais dorer le bœuf haché, ajoute les carottes râpées et la sauce soja, 5 minutes.', 'Répartis riz, bœuf et haricots verts.'],
 falafel: ['Préchauffe le four à 200 °C. Mixe les pois chiches égouttés avec l’oignon, la farine, du cumin, de l’ail, sel et poivre.', 'Forme des petites galettes, pose-les sur une plaque huilée, 25 minutes en les retournant à mi-cuisson.', 'Cuis le boulgour 10 minutes à l’eau salée.', 'Répartis avec le concombre en dés ; sauce : yaourt au soja, citron, ail et menthe.'],
 rizchampi: ['Cuis le riz complet (environ 30 minutes).', 'Fais revenir l’oignon et les champignons émincés 8 minutes dans l’huile.', 'Ajoute les petits pois et le tofu fumé en dés, 5 minutes.', 'Mélange avec le riz, sel, poivre, un peu de persil.'],
 soupecorail: ['Fais revenir l’oignon avec 1 c. à c. de curry ou de cumin.', 'Ajoute les carottes en rondelles, les lentilles rincées, le lait de coco et 1 l d’eau avec un bouillon.', 'Cuis 20 minutes, puis mixe.', 'Ajoute le tofu en dés poêlés au moment de servir.'],
 ratapois: ['Coupe courgettes, aubergines et poivrons en dés.', 'Fais-les revenir 10 minutes dans l’huile dans une grande cocotte.', 'Ajoute les tomates, herbes de Provence, sel, poivre, couvre et cuis 25 minutes.', 'Ajoute les pois chiches rincés et le tofu en dés les 5 dernières minutes.'],
 bolocorail: ['Réhydrate les protéines de soja 10 minutes dans de l’eau chaude, égoutte.', 'Fais revenir l’oignon dans l’huile, ajoute les lentilles rincées, le soja, les tomates et un verre d’eau.', 'Mijote 15 minutes, les lentilles fondent dans la sauce.', 'Cuis les spaghetti complets et mélange.'],
 tempehpoele: ['Cuis le riz complet (environ 30 minutes).', 'Cuis les haricots verts 8 minutes à l’eau salée.', 'Coupe le tempeh en dés, fais-le dorer 6 minutes dans l’huile, ajoute la sauce soja.', 'Ajoute les haricots verts, mélange 2 minutes et répartis avec le riz.'],
 choufcac: ['Préchauffe le four à 200 °C. Mets le chou-fleur en bouquets et les pois chiches égouttés sur une plaque avec du paprika.', '25 minutes au four.', 'Fais dorer le tofu fumé en dés 5 minutes.', 'Délaye le beurre de cacahuète avec la sauce soja et 3 c. à s. d’eau chaude, verse sur le tout.'],
 gratincourg: ['Préchauffe le four à 180 °C. Coupe les courgettes en rondelles, fais-les revenir 8 minutes pour enlever l’eau.', 'Bats les œufs avec la ricotta, sel, poivre, muscade.', 'Mets les courgettes dans un plat, verse le mélange, couvre de fromage.', '25 minutes au four.'],
 quichesans: ['Préchauffe le four à 180 °C. Fais tomber les épinards 3 minutes à la poêle, presse-les.', 'Bats les œufs avec le lait, sel, poivre, muscade.', 'Ajoute épinards et feta émiettée, verse dans un moule, parsème de fromage.', '30 minutes au four, laisse tiédir avant de couper.'],
 pateschampi: ['Cuis les pâtes.', 'Fais revenir les champignons émincés 8 minutes avec de l’ail.', 'Hors du feu, mélange la crème, l’œuf battu et le parmesan.', 'Égoutte les pâtes, ajoute champignons et sauce, mélange vite pour que l’œuf nappe sans cuire.'],
 quinoavoc: ['Cuis le quinoa 12 minutes, laisse refroidir.', 'Cuis les œufs 7 minutes (mollets), passe-les sous l’eau froide et écale-les.', 'Coupe tomates et concombre en dés.', 'Monte les boîtes : quinoa, légumes, œufs. Coupe l’avocat au moment de manger.'],
 poulrata: ['Cuis les lentilles 25 minutes, sale à la fin.', 'Fais revenir courgettes, aubergines et poivrons en dés 10 minutes dans l’huile, ajoute les tomates, 15 minutes.', 'Saisis le poulet en dés 6 à 8 minutes.', 'Mélange poulet et ratatouille, sers avec les lentilles.'],
 thonblancs: ['Rince les haricots blancs.', 'Coupe les tomates en dés et l’oignon finement.', 'Mélange avec le thon émietté, l’huile, un peu de vinaigre, sel, poivre, persil.', 'Répartis dans les boîtes, ça se mange froid.'],
 dindepoireaux: ['Cuis le boulgour 10 minutes à l’eau salée.', 'Fais fondre les poireaux émincés 10 minutes avec un fond d’eau.', 'Ajoute la dinde en lanières, 6 minutes, puis la crème, sel, poivre, 2 minutes.', 'Répartis avec le boulgour.'],
 saumonpatate: ['Préchauffe le four à 200 °C. Coupe les patates douces en cubes, 25 minutes au four.', 'Ajoute les pavés de saumon sur la plaque les 12 dernières minutes.', 'Cuis le brocoli 6 minutes, il doit rester croquant.', 'Répartis dans les boîtes.'],
 boeufchampi: ['Cuis le chou-fleur 15 minutes à l’eau salée et écrase-le en purée.', 'Fais dorer le bœuf haché en l’émiettant.', 'Ajoute les champignons émincés, 8 minutes, puis la crème, sel, poivre.', 'Répartis avec la purée.'],
 poulcorail: ['Fais revenir l’oignon avec 2 c. à c. de curry.', 'Ajoute le poulet en dés, 5 minutes.', 'Verse les lentilles rincées, le lait de coco et 2 verres d’eau, cuis 15 minutes.', 'Ajoute les épinards à la fin, laisse-les fondre.'],
 sgbolo: ['Fais revenir l’oignon et la carotte râpée 5 minutes.', 'Ajoute le bœuf haché, fais-le dorer en l’émiettant.', 'Verse les tomates, sel, poivre, origan, mijote 15 minutes.', 'Cuis les pâtes sans gluten en surveillant, elles deviennent vite molles. Égoutte, mélange, parsème de parmesan.'],
 sgpesto: ['Cuis les pâtes sans gluten, garde un peu d’eau de cuisson.', 'Saisis le poulet en dés 6 à 8 minutes, sel et poivre.', 'Coupe les tomates en quartiers.', 'Mélange pâtes, poulet, pesto et un peu d’eau de cuisson.'],
 sgsaumon: ['Cuis les pâtes sans gluten.', 'Poêle le saumon 4 minutes de chaque côté, puis émiette-le.', 'Fais tomber les épinards dans la même poêle, ajoute la crème, sel et poivre.', 'Mélange le tout.'],
 sgpatescorail: ['Fais revenir l’oignon et la carotte râpée dans l’huile.', 'Ajoute les lentilles rincées, les protéines de soja, les tomates et deux verres d’eau, mijote 20 minutes.', 'Cuis les pâtes sans gluten.', 'Mélange et sale en fin de cuisson.'],
 sgpolentaboeuf: ['Fais revenir les champignons émincés 6 minutes.', 'Ajoute le bœuf, fais dorer, puis les tomates, mijote 10 minutes.', 'Verse la polenta en pluie dans 4 fois son volume d’eau salée bouillante, remue 5 minutes.', 'Ajoute le parmesan et sers avec la sauce.'],
 sgpolentacrev: ['Poêle les courgettes en demi-rondelles 8 minutes dans l’huile.', 'Ajoute les crevettes et de l’ail haché, 4 minutes.', 'Verse la polenta dans 4 fois son volume d’eau salée bouillante, remue 5 minutes, ajoute le parmesan.', 'Répartis dans les boîtes.'],
 sgpolentaratat: ['Coupe les légumes en dés et fais-les revenir 10 minutes dans l’huile.', 'Ajoute les tomates, mijote 20 minutes.', 'Cuis les œufs 9 minutes, écale-les.', 'Cuis la polenta dans 4 fois son volume d’eau salée, ajoute le parmesan, et sers avec la ratatouille et les œufs.'],
 sgwok: ['Cuis le riz.', 'Saisis le poulet en lanières à feu vif dans l’huile, 6 minutes.', 'Ajoute brocoli et carottes en petits morceaux, 6 minutes.', 'Verse le tamari, mélange et répartis avec le riz.'],
 sgtofu: ['Cuis le riz complet (environ 30 minutes).', 'Coupe le tofu en cubes et dore-le 8 minutes dans l’huile.', 'Ajoute les haricots verts cuits à l’eau et les poivrons en lanières, 5 minutes.', 'Verse le tamari et répartis avec le riz.'],
 sgquinoachili: ['Fais revenir l’oignon et les poivrons dans l’huile.', 'Ajoute cumin, paprika, les tomates, les haricots rincés et le maïs.', 'Ajoute le quinoa rincé et un verre d’eau.', 'Mijote 20 minutes en remuant.'],
 sggalette: ['Mélange le sarrasin, un des œufs, du sel et assez d’eau pour une pâte fluide. Laisse reposer 10 minutes.', 'Cuis les galettes dans une poêle huilée.', 'Garnis de jambon et fromage, casse un œuf au milieu, couvre 3 minutes.', 'Plie les bords et sers avec la salade.'],
 tikkachouf: ['Coupe le poulet en dés, mélange-le avec le yaourt et 2 c. à c. de garam masala (ou curry), 10 minutes.', 'Râpe ou mixe le chou-fleur en grains (« riz »), poêle-le 6 minutes.', 'Fais revenir l’oignon dans l’huile, ajoute le poulet, 6 minutes, puis les tomates et le lait de coco, 10 minutes.', 'Répartis avec le riz de chou-fleur.'],
 semoulevege: ['Verse sur la semoule le même volume d’eau bouillante salée, couvre 5 minutes.', 'Cuis les œufs 9 minutes (durs), écale-les.', 'Rince les pois chiches et réchauffe-les à la poêle avec l’huile et du cumin.', 'Répartis semoule, pois chiches, œufs en quartiers et feta émiettée.'],
 ravsteak: ['Cuis les ravioles 2 minutes dans l’eau frémissante (ou dore-les 3 minutes à la poêle), égoutte.', 'Cuis les steaks hachés 3 minutes de chaque côté, sel et poivre.', 'Lave la salade, assaisonne avec l’huile, un peu de vinaigre et de moutarde.', 'Sers aussitôt.'],
 croquemad: ['Beurre légèrement l’extérieur des tranches de pain.', 'Garnis de jambon et d’emmental, referme.', 'Dore 3 minutes de chaque côté à la poêle (ou 10 minutes au four à 200 °C).', 'Cuis un œuf au plat par croque, pose-le dessus et sers avec la salade.'],
 rizhache: ['Cuis le riz.', 'Fais revenir l’oignon et les poivrons en lanières 6 minutes dans l’huile.', 'Ajoute la viande hachée, fais-la dorer en l’émiettant, sel, poivre, 1 c. à c. de paprika.', 'Verse les tomates concassées, mijote 8 minutes et répartis avec le riz.'],
 fritesjambon: ['Préchauffe le four (ou l’air fryer) à 200 °C. Coupe les pommes de terre en frites, mélange avec l’huile et le sel.', '25 minutes au four (15 à l’air fryer), en remuant à mi-cuisson.', 'Prépare la salade avec une vinaigrette légère.', 'Sers les frites avec le jambon et la salade.'],
 pilonsalade: ['Préchauffe le four à 200 °C. Frotte les pilons avec un peu d’huile, sel, paprika et herbes.', 'Enfourne 35 à 40 minutes en les retournant à mi-cuisson.', 'Coupe tomates et concombre, ajoute la salade et le maïs.', 'Assaisonne et sers avec les pilons.'],
 pilonfrites: ['Préchauffe le four à 200 °C. Frotte les pilons avec un peu d’huile, sel, paprika et herbes.', 'Coupe les pommes de terre en frites, huile et sel, et mets-les au four avec les pilons.', '35 à 40 minutes en retournant le tout à mi-cuisson.', 'Sers avec la salade.'],
 patesdinde: ['Cuis les pâtes.', 'Coupe la dinde en dés, saisis-la 6 minutes, retire-la.', 'Fais revenir l’oignon et les champignons émincés 6 minutes.', 'Remets la dinde, verse la crème, laisse épaissir 2 minutes et mélange avec les pâtes.'],
 mignonrata: ['Coupe courgettes, aubergines et poivrons en dés, fais-les revenir 10 minutes dans l’huile.', 'Ajoute les tomates concassées, sel, herbes de Provence, et mijote 20 minutes : c’est la ratatouille.', 'Saisis le filet mignon en médaillons 3 minutes de chaque côté.', 'Verse sur la semoule le même volume d’eau bouillante salée, couvre 5 minutes, égraine et répartis.'],
 burgercar: ['Préchauffe le four à 200 °C. Coupe les carottes en bâtonnets, huile, sel, paprika, 25 minutes au four.', 'Forme les steaks si besoin, cuis-les 3 minutes de chaque côté, pose le cheddar à la fin.', 'Toaste les pains 1 minute à la poêle.', 'Monte les burgers : salade, tomate, steak, et sers avec les frites de carottes.'],
 gratinlard: ['Préchauffe le four à 200 °C. Cuis les pâtes 2 minutes de moins que indiqué.', 'Dore les lardons 3 minutes à la poêle sèche.', 'Mélange pâtes, lardons et crème dans un plat, couvre de fromage, 15 minutes au four.', 'Râpe les carottes et sers avec la salade.'],
 conchichamp: ['Cuis les pâtes.', 'Fais revenir l’oignon et les champignons émincés 8 minutes.', 'Ajoute la crème, sel, poivre, laisse épaissir 2 minutes.', 'Cuis les steaks hachés 3 minutes de chaque côté et sers avec les pâtes à la sauce champignons.'],
 pitas: ['Coupe le poulet en lanières, saisis-le 6 minutes avec cumin et paprika.', 'Coupe tomates et concombre en dés.', 'Mélange le yaourt avec sel, poivre et un peu d’ail ou de citron.', 'Chauffe les pitas 1 minute, ouvre-les et garnis.'],
 cordonbleu: ['Coupe les pommes de terre en dés et fais-les rissoler 20 minutes à la poêle avec l’huile, en remuant.', 'Cuis les haricots verts 8 minutes à l’eau salée.', 'Dore le cordon bleu 4 minutes de chaque côté (ou au four selon le paquet).', 'Sers aussitôt.'],
 pennemex: ['Cuis les pâtes.', 'Fais dorer le bœuf haché avec les poivrons en dés, 1 c. à c. de cumin et de paprika.', 'Ajoute tomates, haricots rouges rincés et maïs, mijote 8 minutes.', 'Mélange avec les pâtes et parsème de fromage.'],
 porclamelles: ['Préchauffe le four à 200 °C. Coupe les pommes de terre en fines lamelles, mélange avec l’huile, sel et herbes.', 'Étale-les sur une plaque, 30 à 35 minutes au four.', 'Cuis les côtes de porc 4 à 5 minutes de chaque côté à la poêle.', 'Sers avec la salade.'],
 panzerotti: ['Préchauffe le four à 200 °C. Découpe la pâte en disques (un bol de 15 cm aide).', 'Sur une moitié : un peu de tomate, du jambon et de la mozzarella. Replie et soude les bords à la fourchette.', '15 à 18 minutes au four, ils doivent être bien dorés.', 'Sers avec la salade.'],
 taglboeuf: ['Cuis les pâtes.', 'Saisis le bœuf en lanières 2 minutes à feu très vif, retire-le.', 'Fais revenir l’oignon, ajoute les tomates, origan, sel, poivre, et mijote 10 minutes.', 'Remets le bœuf 1 minute, mélange avec les pâtes et parsème de parmesan.'],
 caesar: ['Coupe le poulet en lanières, saisis-le 6 à 8 minutes, sel et poivre.', 'Sauce : yaourt, moutarde, un peu de parmesan râpé, citron, sel et poivre.', 'Coupe la salade, ajoute les croûtons et des copeaux de parmesan.', 'Pose le poulet dessus et verse la sauce au moment de manger.'],
 pizzanaan: ['Préchauffe le four à 220 °C.', 'Étale la tomate sur les naans, ajoute le jambon et la mozzarella, un peu d’origan.', '8 à 10 minutes au four.', 'Sers avec la salade.'],
 pizzamaison: ['Préchauffe le four à 240 °C. Déroule la pâte sur sa feuille.', 'Étale la tomate, ajoute jambon, champignons émincés et mozzarella.', '12 à 15 minutes au four.', 'Sers avec la salade.'],
 rizpoulpoiv: ['Cuis le riz.', 'Coupe le poulet en dés, saisis-le 6 minutes dans l’huile.', 'Ajoute l’oignon et les poivrons en lanières, 6 minutes.', 'Verse la sauce soja, mélange 1 minute et répartis avec le riz.'],
 patesboursin: ['Cuis les pâtes.', 'Coupe le poulet en dés, saisis-le 6 minutes, ajoute les champignons émincés 5 minutes.', 'Baisse le feu, ajoute le fromage ail et fines herbes et un peu d’eau de cuisson des pâtes : la sauce devient crémeuse.', 'Mélange avec les pâtes.'],
 painmozza: ['Préchauffe le four à 180 °C.', 'Mélange les œufs, le fromage blanc, les flocons d’avoine et la mozzarella coupée en petits dés, sel, poivre, herbes.', 'Verse dans un petit moule (ou en galettes sur une plaque), 25 minutes au four.', 'Coupe en tranches, garnis de jambon et sers avec la salade.'],
 pinsa: ['Préchauffe le four à 240 °C.', 'Étale la tomate sur la base, ajoute la mozzarella.', '8 à 10 minutes au four.', 'À la sortie, ajoute le jambon cru et la roquette.'],
 rosti: ['Cuis les röstis au four ou à la poêle selon le paquet.', 'Coupe poivrons et aubergines en dés, fais-les revenir 12 minutes dans l’huile, sel, poivre.', 'Ajoute la crème, laisse épaissir 2 minutes.', 'Sers les röstis avec le jambon et la poêlée crémeuse.'],
 patescote: ['Cuis les pâtes.', 'Taille les carottes en fines lamelles avec un économe, poêle-les 5 minutes dans l’huile.', 'Cuis les côtelettes 4 à 5 minutes de chaque côté, sel et poivre.', 'Sers pâtes, carottes et côtelette.'],
 pdtaccordeon: ['Préchauffe le four à 200 °C. Entaille les pommes de terre en fines tranches sans couper jusqu’en bas (pose-les entre deux cuillères en bois).', 'Badigeonne d’huile, sel, 40 minutes au four.', 'Glisse du jambon et de la mozzarella dans les fentes, 8 minutes de plus.', 'Sers avec la salade.'],
 carbo: ['Cuis les pâtes, garde un verre d’eau de cuisson.', 'Dore les lardons 4 minutes à la poêle sèche.', 'Bats les œufs avec le parmesan et beaucoup de poivre.', 'Hors du feu, mélange pâtes, lardons et œufs, ajoute un peu d’eau de cuisson pour que ce soit crémeux (les œufs ne doivent pas cuire).'],
 croquettes: ['Cuis les pommes de terre 20 minutes à l’eau salée, écrase-les en purée épaisse.', 'Mélange avec le jambon haché et la mozzarella en petits dés, forme des boulettes.', 'Passe-les dans l’œuf battu puis la chapelure.', 'Dore-les 15 minutes au four à 200 °C avec un filet d’huile (ou à l’air fryer), sers avec la salade.'],
 tacosleger: ['Coupe les pommes de terre en frites, sel et paprika, 25 minutes au four à 210 °C.', 'Coupe le poulet en dés, saisis-le 7 minutes avec ail et paprika.', 'Sauce fromagère : fromage blanc, moutarde et mozzarella, tiédis 1 minute à feu très doux.', 'Garnis la tortilla, plie-la en carré et grille 2 minutes de chaque côté.'],
 carbolegere: ['Cuis les spaghetti et garde un verre d’eau de cuisson.', 'Dore le bacon coupé en lanières, sans matière grasse.', 'Bats l’œuf avec le fromage blanc, le parmesan et beaucoup de poivre.', 'Hors du feu, mélange pâtes, bacon et sauce avec un peu d’eau de cuisson.'],
 saladeburger: ['Coupe les pommes de terre en petits dés, 25 minutes au four à 210 °C.', 'Émiette et dore le bœuf haché avec sel et poivre.', 'Sauce : fromage blanc, moutarde et cornichons hachés.', 'Monte le bol : laitue, tomates, oignon, bœuf, cheddar, pommes de terre. La sauce à part.'],
 kebabpita: ['Coupe le poulet en fines lanières avec cumin, paprika, ail et sel.', 'Saisis 7 minutes à feu vif pour bien dorer.', 'Sauce blanche : yaourt, ail râpé, citron et herbes.', 'Ouvre le pita chaud et garnis au dernier moment.'],
 pizzaprot: ['Mélange la farine, le fromage blanc, 1 c. à c. de levure chimique et du sel.', 'Étale finement sur du papier cuisson, 8 minutes au four à 220 °C.', 'Garnis de tomate, jambon, champignons et mozzarella.', 'Remets 10 minutes au four.'],
 croustypoulet: ['Cuis le riz.', 'Coupe le poulet en bâtonnets, passe-les dans l’œuf battu puis la chapelure.', '18 minutes au four à 210 °C, en retournant à mi-cuisson.', 'Sauce : fromage blanc, miel et soja. Sers avec le riz et le concombre.'],
 nuggetsfour: ['Coupe les patates douces en frites, 25 minutes au four à 210 °C.', 'Sale et épice le haché, forme des nuggets, passe-les dans l’œuf puis la chapelure.', '15 minutes au four à 200 °C, retourne à mi-cuisson.', 'Cuis les haricots verts. Sauce : yaourt et moutarde.'],
 maccheese: ['Cuis les pâtes, ajoute le brocoli les 4 dernières minutes.', 'Mixe le cottage cheese avec le lait, sel, poivre et une pointe de moutarde.', 'Égoutte, remets dans la casserole à feu doux avec la sauce et le cheddar.', 'Mélange jusqu’à ce que le fromage fonde.'],
 lasagnecourg: ['Coupe les courgettes en longues tranches, sale-les 10 minutes puis éponge-les.', 'Dore l’oignon et le bœuf, ajoute les tomates, 10 minutes à feu doux.', 'Alterne courgettes, sauce et ricotta dans un plat, termine par la mozzarella.', '30 minutes au four à 190 °C.'],
 fishchips: ['Coupe les pommes de terre en frites, 30 minutes au four à 210 °C.', 'Passe le cabillaud dans l’œuf battu puis la chapelure.', 'Ajoute-le sur la plaque pour les 15 dernières minutes.', 'Cuis les petits pois. Sauce : yaourt, cornichons hachés et citron.'],
 cuisseroti: ['Coupe pommes de terre, carottes et oignon en morceaux, mélange avec l’huile, thym et sel.', 'Pose les hauts de cuisse dessus, peau vers le haut.', '45 minutes au four à 200 °C, en remuant les légumes à mi-cuisson.'],
 potaufeu: ['Mets la viande, l’oignon et un bouquet garni dans une cocotte d’eau salée, porte à frémissement et écume.', 'Laisse mijoter 45 minutes à couvert.', 'Ajoute carottes, poireaux et pommes de terre, encore 30 minutes. Sers avec la moutarde.'],
 porcmoutarde: ['Cuis les pâtes.', 'Dore le porc en médaillons 3 minutes par face, réserve.', 'Fais sauter les champignons, ajoute crème et moutarde.', 'Remets le porc 5 minutes et mélange avec les pâtes.'],
 parmpatate: ['Cuis les patates douces 20 minutes à l’eau, écrase-les.', 'Dore l’oignon, la carotte en dés et le haché 10 minutes.', 'Étale la viande dans un plat, couvre de purée et de fromage.', '15 minutes au four à 200 °C.'],
 boeufcarotte: ['Dore le bœuf avec l’oignon dans l’huile.', 'Ajoute les carottes en rondelles, un bouillon et de l’eau à hauteur.', 'Mijote 45 minutes à couvert.', 'Ajoute les pommes de terre et cuis encore 20 minutes.'],
 quichelor: ['Préchauffe le four à 190 °C.', 'Bats les œufs avec la farine, le lait et la crème, poivre.', 'Ajoute les allumettes et le fromage, verse dans un moule huilé.', '30 minutes au four. Sers avec la salade.'],
 tomfarcie: ['Évide les tomates et garde la pulpe.', 'Mélange le bœuf, l’oignon haché, la chapelure, sel et herbes, farcis les tomates.', 'Mets le riz et la pulpe au fond du plat avec un verre d’eau, pose les tomates dessus.', '40 minutes au four à 190 °C.'],
 courgfarcie: ['Coupe les courgettes en deux et creuse-les.', 'Dore l’oignon, la chair et le porc, ajoute la tomate.', 'Farcis, parsème de fromage, 30 minutes au four à 190 °C.', 'Cuis le riz à côté.'],
 poivfarci: ['Cuis le riz.', 'Dore l’oignon et le bœuf, ajoute la tomate et le riz.', 'Remplis les poivrons coupés en deux, parsème de fromage.', '30 minutes au four à 190 °C.'],
 gratinpdt: ['Tranche finement les pommes de terre.', 'Alterne pommes de terre et jambon dans un plat, avec ail et muscade.', 'Verse lait et crème, couvre de fromage.', '45 minutes au four à 180 °C. Sers avec la salade.'],
 paella: ['Dore le poulet et l’oignon dans l’huile.', 'Ajoute poivron, tomate, riz et une pincée de safran ou curcuma.', 'Verse deux volumes d’eau, cuis 15 minutes sans remuer.', 'Ajoute crevettes et petits pois pour les 5 dernières minutes.'],
 risotto: ['Fais revenir l’oignon et les champignons.', 'Ajoute le riz, puis du bouillon petit à petit en remuant, 18 minutes.', 'Saisis le poulet en dés à part.', 'Mélange avec le parmesan hors du feu.'],
 bibimbap: ['Cuis le riz.', 'Marine le bœuf dans soja, miel et ail, saisis 3 minutes.', 'Fais tomber les épinards, coupe carotte et concombre en bâtonnets.', 'Dispose sur le riz avec un œuf au plat.'],
 padthai: ['Cuis les nouilles (ou des spaghetti), égoutte.', 'Saisis les crevettes et l’oignon 3 minutes, brouille l’œuf à côté.', 'Mélange cacahuète, soja, miel et citron vert.', 'Ajoute nouilles, carotte râpée et sauce, 2 minutes à feu vif.'],
 ramen: ['Fais chauffer un bouillon avec soja, ail et gingembre.', 'Poche le poulet 12 minutes dedans, effiloche-le.', 'Cuis l’œuf 6 minutes, les nouilles à part.', 'Ajoute les légumes au bouillon 3 minutes et monte les bols.'],
 yakitori: ['Mélange soja, miel et ail.', 'Enfile poulet et poireau sur des brochettes, badigeonne.', '12 minutes au four à 220 °C, en retournant et relaquant.', 'Sers avec le riz et le concombre.'],
 aigredoux: ['Cuis le riz.', 'Saisis le poulet en dés 6 minutes.', 'Ajoute poivrons et oignon, 5 minutes.', 'Verse tomate, miel, soja et un trait de vinaigre, laisse napper.'],
 tajine: ['Dore le poulet avec l’oignon et du ras-el-hanout.', 'Ajoute carottes, courgettes, dattes et un verre d’eau.', 'Couvre et mijote 40 minutes.', 'Prépare la semoule.'],
 keftas: ['Mélange bœuf, oignon râpé, cumin, persil et sel, forme des boulettes allongées.', 'Cuis-les 10 minutes à la poêle.', 'Prépare la semoule.', 'Sauce : yaourt, ail, menthe. Ajoute tomate et concombre en dés.'],
 moussaka: ['Fais rôtir aubergines et pommes de terre en tranches 20 minutes à 200 °C.', 'Dore l’oignon et le bœuf, ajoute la tomate et de la cannelle.', 'Alterne en couches, couvre de fromage blanc battu avec l’œuf et de râpé.', '25 minutes au four à 190 °C.'],
 enchiladas: ['Poche puis effiloche le poulet.', 'Mélange avec haricots, poivron et la moitié de la tomate épicée.', 'Roule dans la tortilla, couvre du reste de sauce et de mozzarella.', '15 minutes au four à 200 °C.'],
 chiliblanc: ['Dore le poulet en dés avec l’oignon et du cumin.', 'Ajoute poivron, haricots, maïs et un verre de bouillon.', 'Mijote 20 minutes, écrase quelques haricots pour lier.', 'Termine avec le yaourt hors du feu.'],
 tandoori: ['Marine le poulet dans la moitié du yaourt avec des épices tandoori.', '20 minutes au four à 220 °C.', 'Cuis le riz.', 'Raïta : reste du yaourt, concombre râpé, menthe et sel.'],
 cantonais: ['Cuis le riz et laisse-le refroidir.', 'Fais une omelette fine et coupe-la.', 'Saute le riz à feu vif avec petits pois et carotte.', 'Ajoute jambon, omelette et soja.'],
 thaicrev: ['Chauffe une cuillère de pâte de curry, verse le coco et 25 cl de bouillon.', 'Ajoute carotte, poivron et champignons 8 minutes.', 'Plonge les crevettes 3 minutes, citron vert.', 'Sers avec le riz.'],
 souplent: ['Dore les allumettes avec l’oignon.', 'Ajoute carotte, poireau, lentilles rincées et 70 cl de bouillon.', 'Mijote 30 minutes.', 'Mixe la moitié pour lier.'],
 veloutecourg: ['Fais revenir l’oignon, ajoute les courgettes et de l’eau à hauteur.', 'Cuis 15 minutes et mixe.', 'Grille le pain, tartine de cottage et pose le jambon.'],
 souptomate: ['Fais revenir l’oignon, ajoute tomates, haricots blancs et un verre d’eau.', 'Mijote 15 minutes et mixe avec du basilic.', 'Grille le pain avec la mozzarella.', 'Sers ensemble.'],
 minestrone: ['Dore le poulet en petits dés.', 'Ajoute les légumes, la tomate et 60 cl de bouillon, 20 minutes.', 'Ajoute pâtes et haricots, 10 minutes.', 'Sers avec le parmesan.'],
 salcrev: ['Cuis le quinoa et laisse refroidir.', 'Saisis les crevettes 3 minutes avec ail.', 'Coupe avocat, concombre et tomate.', 'Assaisonne avec huile et citron.'],
 sallent: ['Cuis les lentilles 25 minutes, égoutte.', 'Cuis l’œuf 9 minutes.', 'Ajoute carotte et tomate en dés.', 'Assaisonne moutarde et huile, émiette la feta.'],
 salgrecque: ['Saisis le poulet avec origan et citron, tranche-le.', 'Coupe tomates et concombre en gros morceaux.', 'Ajoute la feta et un filet d’huile.', 'Sers avec le pain.'],
 taboule: ['Couvre la semoule du même volume d’eau bouillante, 5 minutes, égraine et laisse refroidir.', 'Coupe tomate et concombre en petits dés.', 'Ajoute thon, pois chiches, menthe, citron et huile.', 'Laisse au frais.'],
 salpdt: ['Cuis les pommes de terre et l’œuf, laisse refroidir.', 'Sauce : yaourt, moutarde, aneth, citron.', 'Coupe tout en morceaux.', 'Mélange au dernier moment.'],
 cabprovence: ['Fais revenir oignon et poivron dans l’huile.', 'Ajoute la tomate et des herbes, 10 minutes.', 'Pose le cabillaud dessus, couvre 8 minutes.', 'Sers avec le riz.'],
 papillote: ['Coupe les pommes de terre en fines rondelles, précuis-les 8 minutes.', 'Dépose sur du papier cuisson avec courgettes, tomate et saumon.', 'Sel, aneth, citron, ferme bien.', '20 minutes au four à 200 °C.'],
 parmpoisson: ['Cuis les pommes de terre, écrase avec le lait.', 'Fais fondre les poireaux 10 minutes.', 'Ajoute le cabillaud émietté, verse dans un plat, couvre de purée et de fromage.', '20 minutes au four à 200 °C.'],
 cabpesto: ['Mélange pesto et chapelure, étale sur le cabillaud.', '15 minutes au four à 200 °C.', 'Cuis les haricots verts.', 'Prépare la semoule.'],
 saumnouil: ['Cuis nouilles et brocoli.', 'Saisis le saumon en cubes 4 minutes.', 'Ajoute soja, miel et ail, laisse napper.', 'Mélange le tout.'],
 currycrev: ['Fais revenir l’oignon avec du curry.', 'Ajoute tomate et coco, 8 minutes.', 'Ajoute crevettes et épinards, 4 minutes.', 'Sers avec le riz.'],
 wrapfume: ['Tartine la tortilla de cottage, citron et poivre.', 'Ajoute saumon fumé, concombre en lamelles et roquette.', 'Roule serré et coupe en deux.'],
 gnocchiep: ['Poêle les gnocchis 8 minutes jusqu’à ce qu’ils dorent.', 'Fais tomber les épinards avec de l’ail.', 'Ajoute ricotta et cottage à feu doux.', 'Mélange et parsème de parmesan.'],
 tortillaesp: ['Poêle pommes de terre et oignon en fines tranches 15 minutes.', 'Mélange avec les œufs battus, le fromage et le sel.', 'Cuis à feu doux 8 minutes, retourne avec une assiette, 4 minutes.', 'Sers avec les tomates.'],
 huevos: ['Fais mijoter haricots, tomate et poivron avec du cumin 8 minutes.', 'Creuse des puits et casse les œufs, couvre 5 minutes.', 'Chauffe la tortilla.', 'Sers avec la feta émiettée.'],
 pestocourg: ['Cuis les pâtes.', 'Poêle les courgettes en demi-lunes 8 minutes.', 'Mélange pesto et cottage avec un peu d’eau de cuisson.', 'Assemble et ajoute le parmesan.'],
 toriyakitofu: ['Presse le tofu et coupe-le en cubes.', 'Dore-le 8 minutes à la poêle.', 'Verse soja, miel et ail, laque 2 minutes.', 'Sers avec riz, edamame et carotte.'],
 poivquinoa: ['Cuis le quinoa.', 'Mélange avec pois chiches, tomate, oignon et la moitié de la feta.', 'Remplis les poivrons, ajoute le reste de feta.', '30 minutes au four à 190 °C.'],
 blanqpoisson: ['Fais suer poireau, carotte et champignons 10 minutes.', 'Ajoute un verre de bouillon, 10 minutes.', 'Poche le cabillaud 8 minutes à couvert, puis ajoute crème et citron.', 'Sers avec le riz.']
};
const mesPlats = () => Object.entries(S().mxpl || {}).filter(([, x]) => x?.nom && x.ing).map(([id, x]) => { for (const n in x.nut || {}) if (!ING[n] && Array.isArray(x.nut[n])) ING[n] = x.nut[n]; for (const n in x.mac || {}) if (!EXT[n] && ING[n] && Array.isArray(x.mac[n])) EXT[n] = [n, ING[n][0], ING[n][1], ...x.mac[n]]; return [id, x]; }).map(([id, x]) => ({ ...mkPlat('u' + id, x.nom, autoTags(x.ing), +x.min || 0, x.ing), mine: id }));
const allPlats = () => [...mesPlats(), ...PLATS].map(echange);
const courant = d => !d.tags.includes('plaisir'); // les plats plaisir ne sont jamais proposés tout seuls
/* Échanges d'ingrédients qui ont du sens. Le choix vaut pour le foyer (le plat est cuisiné une fois) : mxsw.<plat>.<ingrédient> = remplaçant */
const ECHANGES = {
 'Lardons': ['Bacon 3 %', 'Allumettes de jambon'],
 'Crème fraîche épaisse': ['Crème légère 15 %', 'Yaourt grec 0 %'],
 'Crème légère 15 %': ['Crème légère 7 %', 'Yaourt grec 0 %'],
 'Riz basmati': ['Riz complet', 'Quinoa', 'Boulgour'],
 'Pâtes': ['Spaghetti complets', 'Pâtes sans gluten'],
 'Sauce soja': ['Sauce soja sans gluten (tamari)'],
 'Bœuf haché 15 %': ['Bœuf haché 5 %', 'Haché de poulet', 'Haché végétal (soja)'],
 'Bœuf haché 5 %': ['Haché de poulet', 'Haché végétal (soja)'],
 'Frites surgelées au four': ['Pommes de terre', 'Patates douces']
};
function echange(d) {
 const m = d && !d.sw && S().mxsw?.[String(d.base || d.id).split('~')[0]]; if (!m) return d;
 const ing = {}; let change = false;
 for (const n in d.ing) { const to = n !== d.vk && m[slug(n)], k = to && ING[to] ? to : n; if (k !== n) change = true; ing[k] = (ing[k] || 0) + d.ing[n]; }
 if (!change) return d;
 const tags = d.tags.filter(t => !['leger', 'prot', 'rapide', 'vege', 'vegan', 'diab', 'sg'].includes(t));
 return { ...d, ...mkPlat(d.id, d.nom, tags, d.min, ing), sw: true, ing0: d.ing };
}
function echanges(d) {
 const ing0 = d.ing0 || d.ing, L = Object.keys(ing0).filter(n => ECHANGES[n] && n !== d.vk); if (!L.length) return '';
 const base = String(d.base || d.id).split('~')[0], m = S().mxsw?.[base] || {};
 const kcal = (n, to) => mkPlat(d.id, d.nom, [], d.min, Object.fromEntries(Object.entries(d.ing).map(([k, g]) => [k === (m[slug(n)] || n) ? to : k, g]))).kcal;
 return `<div class="tf-ech"><h4 class="tf-lab">Adapter à tes goûts</h4>${L.map(n => `<label class="tf-vsel fiche"><span>${esc(n)}</span><select data-rpc="ech" data-id="${esc(base)}" data-n="${esc(n)}" aria-label="Remplacer ${esc(n)}">${[n, ...ECHANGES[n]].map(o => `<option value="${esc(o)}"${(m[slug(n)] || n) === o ? ' selected' : ''}>${esc(o)} · ${kcal(n, o)} kcal</option>`).join('')}</select></label>`).join('')}${d.sw ? '<p class="mut" style="margin:4px 0 0;font-size:var(--t-s)">La liste de courses suit ton choix. Dans la préparation, utilise le produit choisi.</p>' : ''}</div>`;
}
/* ---------- Viande au choix ----------
   Un plat avec une viande (poulet, dinde, bœuf, porc…) se décline : l'id « curry~boeuf » = le plat « curry » avec du bœuf
   à la place, même poids. Le nom, les étapes, les calories, les tags et la liste de courses suivent la viande choisie.
   L'id décliné est rangé tel quel dans la semaine (mxmp.<lundi>.d), le journal et le partage : aucune donnée en plus. */
const VOPT = {
 m: { /* en morceaux */
  poulet: { ing: 'Blanc de poulet', V: 'Poulet', au: 'au poulet', de: 'de poulet', le: 'le poulet', c: 'Poulet' },
  dinde: { ing: 'Escalope de dinde', V: 'Dinde', au: 'à la dinde', de: 'de dinde', le: 'la dinde', c: 'Dinde' },
  boeuf: { ing: 'Bœuf émincé', V: 'Bœuf', au: 'au bœuf', de: 'de bœuf', le: 'le bœuf', c: 'Bœuf', tip: 'Avec du bœuf : saisis-le à feu très vif, 2 à 3 minutes seulement, pour qu’il reste tendre.' },
  porc: { ing: 'Filet mignon de porc', V: 'Porc', au: 'au porc', de: 'de porc', le: 'le porc', c: 'Porc', tip: 'Avec du porc : coupe le filet mignon en lanières et cuis-le bien, 8 minutes environ, sans rose au centre.' },
  crevettes: { ing: 'Crevettes décortiquées', V: 'Crevettes', au: 'aux crevettes', de: 'de crevettes', le: 'les crevettes', c: 'Crevettes', tip: 'Avec des crevettes : elles cuisent vite, 3 à 4 minutes, ajoute-les à la fin.' },
  tofu: { ing: 'Tofu ferme', V: 'Tofu', au: 'au tofu', de: 'de tofu', le: 'le tofu', c: 'Tofu (végé)', tip: 'Avec du tofu : coupe-le en cubes, sèche-le dans un torchon et dore-le 8 minutes avant de suivre la recette.' } },
 h: { /* haché */
  boeuf: { ing: 'Bœuf haché 5 %', V: 'Bœuf', au: 'au bœuf', de: 'de bœuf', le: 'le bœuf haché', c: 'Bœuf' },
  poulet: { ing: 'Haché de poulet', V: 'Poulet', au: 'au poulet', de: 'de poulet', le: 'le poulet haché', c: 'Poulet' },
  porc: { ing: 'Haché de porc', V: 'Porc', au: 'au porc', de: 'de porc', le: 'le porc haché', c: 'Porc' },
  vege: { ing: 'Haché végétal (soja)', V: 'Végé', au: 'végé', de: 'végé', le: 'le haché végétal', c: 'Végé (soja)', tip: 'Avec du haché végétal : il cuit en 5 minutes, ajoute un peu plus d’épices, il est moins goûteux que la viande.' } }
};
/* ingrédient de départ -> [famille, option] (les hauts de cuisse restent « poulet ») */
const VING = { 'Haut de cuisse de poulet': ['m', 'poulet'] };
for (const f in VOPT) for (const o in VOPT[f]) VING[VOPT[f][o].ing] = VING[VOPT[f][o].ing] || [f, o];
/* plats où la viande ne se change pas (steak haché, tofu déjà végé) ; plats où les crevettes vont bien */
const VNON = new Set(['fritessteak', 'tofuwok', 'mignon', 'mignonrata']);
/* plats dont l'identité tient à la viande : seules ces viandes sont proposées (une bolognaise au poulet ou au porc, non) */
const VBOEUF = ['boeuf', 'vege', 'tofu'], VVOL = ['poulet', 'dinde', 'tofu'];
const VLIM = { bolo: VBOEUF, lasagnebol: VBOEUF, chili: VBOEUF, hachis: VBOEUF, smashtacos: VBOEUF, burgerbowl: VBOEUF, burgercar: VBOEUF, ravsteak: VBOEUF, conchichamp: VBOEUF, bowlboeuf: VBOEUF, boeufcomplet: VBOEUF, boeufchampi: VBOEUF, coreen: VBOEUF, aubergine: VBOEUF, pennemex: VBOEUF, taglboeuf: VBOEUF, stroganoff: VBOEUF,
 'rs-marryme': VVOL, 'rs-naanfarci': VVOL, 'rs-gyrosbowl': VVOL, 'rs-bangbang': VVOL, 'rs-soupebroc': VVOL, 'rs-tacoburger': VBOEUF, butterchick: VVOL, basquaise: VVOL, caesar: VVOL, tikkachouf: VVOL, soupe: VVOL, poulcorail: VVOL };
const VCREV = new Set(['curry', 'wok', 'rizsaute', 'pesto', 'mielail', 'currythai', 'teriyaki', 'nouilles', 'fajitas', 'burrito', 'gnocchis', 'champpoulet', 'wraps', 'quesa', 'butterchick', 'sautethai']);
const VMOT = /\b(poulet|dinde|bœuf haché|bœuf|porc|filet mignon)\b/i;
function vInit(d) {
 if (VNON.has(d.id)) return;
 const k = Object.keys(d.ing).find(n => VING[n]); if (!k) return;
 const [f, o] = VING[k], opts = Object.keys(VOPT[f]).filter(x => (x !== 'crevettes' || VCREV.has(d.id) || o === 'crevettes') && (!VLIM[d.id] || x === o || VLIM[d.id].includes(x)));
 if (opts.length < 2) return;
 Object.assign(d, { vf: f, v0: o, v: o, vk: k, vopts: opts, tpl: d.nom, base: d.id });
 if (/\{(V|au|de)\}/.test(d.nom)) d.nom = vNom(d, o);
}
/* nom du plat pour une viande : modèle {au}/{de}/{V}, sinon on remplace le mot de la viande dans le nom */
function vNom(d, o) {
 const x = VOPT[d.vf][o], t = d.tpl;
 if (/\{(V|au|de)\}/.test(t)) return t.replace('{V}', x.V).replace('{au}', x.au).replace('{de}', x.de);
 if (o === d.v0) return t;
 if (d.base === 'butterchick') return `Curry façon butter chicken ${x.au}`;
 if (d.base === 'chili' && o === 'vege') return 'Chili sin carne (haché végétal)';
 const r = t.replace(/\b(au|à la|aux|du|de la|de|d’)\s*(poulet|dinde|bœuf haché|bœuf|porc)\b/i, (_, p) => /^(de|du|de la|d’)$/i.test(p) ? x.de : x.au);
 if (r !== t) return r;
 if (VMOT.test(t)) return t.replace(VMOT, m => m[0] === m[0].toUpperCase() ? x.V : x.V.toLowerCase());
 return `${t} ${x.au}`;
}
const VPLAT = new Map();
function variante(d, o) {
 if (d?.base && d.base !== d.id) d = PLATS.find(x => x.id === d.base);
 if (!d?.vf || !VOPT[d.vf][o] || !d.vopts.includes(o)) return null; if (o === d.v0) return d;
 const id = `${d.id}~${o}`; if (VPLAT.has(id)) return VPLAT.get(id);
 const x = VOPT[d.vf][o], ing = {}; for (const n in d.ing) ing[n === d.vk ? x.ing : n] = d.ing[n];
 const t = d.tags.filter(g => !['viande', 'poisson', 'vege', 'vegan', 'diab', 'leger', 'prot', 'rapide', 'sg'].includes(g)); t.unshift(o === 'crevettes' ? 'poisson' : o === 'tofu' || o === 'vege' ? 'vege' : 'viande');
 if (o !== 'crevettes' && d.tags.includes('poisson') && Object.keys(ing).some(n => ING[n]?.[2] === 'Poissonnerie' || n === 'Thon au naturel')) t.push('poisson');
 const v = { ...mkPlat(id, vNom(d, o), t, d.min, ing), vf: d.vf, v0: d.v0, v: o, vk: x.ing, vopts: d.vopts, tpl: d.tpl, base: d.id };
 VPLAT.set(id, v); return v;
}
/* ---------- Vu sur les réseaux (2026-12-25) : les recettes qui ont beaucoup tourné, refaites plus légères et protéinées.
   Idées reprises, quantités, textes et dessins à nous. Une portion crue ; étiquette « reseaux ». ---------- */
const RESEAUX = [
 ['feta', 'Pâtes à la feta rôtie, poulet et tomates', ['viande', 'pates'], 35, { 'Blanc de poulet': 130, 'Spaghetti complets': 60, 'Tomates': 200, 'Feta': 30, 'Huile d’olive': 3 },
  ['Préchauffe le four à 200 °C. Mets les tomates coupées et la feta entière dans un plat avec l’huile, l’ail et l’origan.', 'Enfourne 25 minutes, jusqu’à ce que les tomates éclatent.', 'Cuis les pâtes, et le poulet en dés 7 minutes à la poêle.', 'Écrase feta et tomates en sauce, ajoute pâtes et poulet, mélange.']],
 ['bolsaumon', 'Bol saumon émietté, riz et sauce crémeuse piquante', ['poisson'], 20, { 'Pavé de saumon': 120, 'Riz basmati': 50, 'Concombre': 100, 'Skyr': 40, 'Sauce soja': 10, 'Avocat': 30 },
  ['Cuis le riz. Cuis le saumon 8 minutes à la poêle.', 'Émiette le saumon à la fourchette sur le riz chaud.', 'Mélange le skyr avec une pointe de sauce piquante.', 'Ajoute concombre et avocat en tranches, la sauce et la sauce soja. Des feuilles de nori si tu en as.']],
 ['concombre', 'Salade de concombre croquante au poulet', ['viande'], 15, { 'Blanc de poulet': 160, 'Concombre': 250, 'Edamame (surgelés)': 60, 'Sauce soja': 15, 'Beurre de cacahuète': 10, 'Riz basmati': 30 },
  ['Coupe le concombre en fines rondelles, sale, laisse 10 minutes et égoutte.', 'Cuis le riz, et le poulet 12 minutes à la poêle, puis effiloche-le.', 'Mélange sauce soja, beurre de cacahuète, un peu d’eau, vinaigre, ail et piment.', 'Mets tout dans une boîte fermée et secoue.']],
 ['wrapplie', 'Wrap plié en quatre, poulet et crudités', ['viande'], 15, { 'Tortillas de blé': 60, 'Blanc de poulet': 120, 'Mozzarella light': 30, 'Tomates': 60, 'Laitue': 30, 'Fromage blanc 0 %': 40 },
  ['Saisis le poulet en lanières avec des épices.', 'Coupe la tortilla du centre jusqu’au bord : elle a 4 quarts.', 'Garnis un quart de sauce au fromage blanc, puis poulet, mozzarella, crudités.', 'Plie quart sur quart en triangle, dore 2 minutes par face.']],
 ['streetcorn', 'Salade de pâtes au poulet et maïs grillé', ['viande', 'pates'], 25, { 'Blanc de poulet': 140, 'Pâtes': 55, 'Maïs (conserve)': 70, 'Fromage blanc 0 %': 60, 'Feta': 20, 'Oignons': 20 },
  ['Cuis les pâtes, rince-les à l’eau froide.', 'Fais griller le maïs à sec dans une poêle très chaude, 5 minutes.', 'Cuis le poulet en dés avec paprika et cumin.', 'Mélange tout avec le fromage blanc, du citron vert, l’oignon et la feta.']],
 ['marryme', 'Poulet « marry me » : sauce tomate crémeuse au parmesan', ['viande'], 25, { 'Blanc de poulet': 160, 'Tomates concassées': 150, 'Crème légère 7 %': 40, 'Parmesan': 10, 'Épinards': 100, 'Riz basmati': 50 },
  ['Dore le poulet 4 minutes par face, réserve-le.', 'Dans la même poêle, fais revenir ail, origan et un peu de piment, puis les tomates.', 'Ajoute crème et parmesan, remets le poulet, laisse 10 minutes à feu doux.', 'Ajoute les épinards à la fin. Sers avec le riz.']],
 ['smashpdt', 'Pommes de terre écrasées croustillantes et poulet', ['viande'], 40, { 'Blanc de poulet': 150, 'Pommes de terre': 220, 'Fromage blanc 0 %': 60, 'Parmesan': 10, 'Huile d’olive': 5, 'Haricots verts': 120 },
  ['Cuis les petites pommes de terre 15 minutes à l’eau.', 'Écrase-les sur une plaque avec le fond d’un verre, huile, ail et parmesan.', 'Enfourne 20 minutes à 220 °C, ou à l’air fryer.', 'Cuis poulet et haricots, sers avec la sauce au fromage blanc et aux herbes.']],
 ['rizcroustillant', 'Salade de riz croustillant, saumon et concombre', ['poisson'], 30, { 'Pavé de saumon': 120, 'Riz basmati': 50, 'Concombre': 120, 'Edamame (surgelés)': 60, 'Sauce soja': 15, 'Huile d’olive': 3 },
  ['Cuis le riz et laisse-le refroidir (ou prends un reste de la veille).', 'Étale-le sur une plaque avec l’huile et la moitié de la sauce soja, 20 minutes à 210 °C.', 'Cuis le saumon et émiette-le.', 'Mélange au dernier moment avec concombre, edamame, citron vert et le reste de sauce.']],
 ['bangbang', 'Poulet bang bang au four, riz et brocoli', ['viande'], 30, { 'Blanc de poulet': 160, 'Chapelure': 15, 'Riz basmati': 45, 'Brocoli': 150, 'Fromage blanc 0 %': 60, 'Miel': 8 },
  ['Coupe le poulet en bouchées, enrobe-les d’un peu de fromage blanc puis de chapelure.', 'Enfourne 18 minutes à 210 °C (ou air fryer 12 minutes).', 'Mélange le reste de fromage blanc, le miel et une sauce piquante.', 'Sers avec riz et brocoli, la sauce par-dessus.']],
 ['naanfarci', 'Naan farci au poulet façon butter chicken', ['viande'], 25, { 'Pain naan': 90, 'Blanc de poulet': 120, 'Yaourt grec 0 %': 60, 'Tomates concassées': 80, 'Mozzarella light': 30, 'Concombre': 100 },
  ['Coupe le poulet en petits dés, mélange avec la moitié du yaourt et des épices tandoori.', 'Saisis-le 6 minutes, ajoute les tomates, laisse réduire.', 'Ouvre le naan en poche, garnis de poulet et de mozzarella.', '5 minutes au four à 200 °C. Sers avec concombre et le reste de yaourt.']],
 ['bbqquesa', 'Quesadilla poulet, miel et sauce barbecue', ['viande'], 20, { 'Tortillas de blé': 60, 'Blanc de poulet': 140, 'Mozzarella light': 40, 'Sauce barbecue': 15, 'Miel': 5, 'Laitue': 50 },
  ['Cuis le poulet en petits morceaux à la poêle.', 'Ajoute sauce barbecue et miel, laisse caraméliser 1 minute.', 'Garnis la moitié de la tortilla de poulet et mozzarella, referme.', 'Dore 2 à 3 minutes par face, coupe en triangles, sers avec la salade.']],
 ['soupebroc', 'Soupe brocoli-cheddar protéinée au poulet', ['viande'], 30, { 'Brocoli': 250, 'Carottes': 60, 'Oignons': 30, 'Blanc de poulet': 120, 'Cheddar': 25, 'Lait demi-écrémé': 100, 'Pain complet': 30 },
  ['Fais revenir oignon et carottes, ajoute le brocoli et de l’eau avec un bouillon.', 'Laisse cuire 15 minutes avec le poulet entier.', 'Retire le poulet, effiloche-le. Mixe à moitié la soupe avec le lait et le cheddar.', 'Remets le poulet, sers avec le pain.']],
 ['cajun', 'Pâtes crémeuses cajun au poulet et brocoli', ['viande', 'pates'], 25, { 'Blanc de poulet': 140, 'Pâtes': 60, 'Brocoli': 150, 'Cottage cheese': 80, 'Lait demi-écrémé': 50, 'Parmesan': 8 },
  ['Cuis les pâtes, ajoute le brocoli 4 minutes avant la fin.', 'Saisis le poulet en lanières avec des épices cajun.', 'Mixe cottage cheese, lait et parmesan en sauce lisse.', 'Mélange tout hors du feu avec un peu d’eau de cuisson.']],
 ['toastfour', 'Toast croustillant à l’œuf, dinde et fromage', ['viande'], 15, { 'Pain complet': 60, 'Œufs': 120, 'Blanc de dinde (tranches)': 60, 'Mozzarella light': 30, 'Tomates': 100 },
  ['Creuse le centre des tranches de pain avec le dos d’une cuillère.', 'Pose la dinde, casse un œuf dans chaque creux, entoure de mozzarella.', 'Enfourne 10 minutes à 200 °C (ou air fryer 7 minutes).', 'Poivre et sers avec les tomates.']],
 ['tacoburger', 'Tacos façon burger, pressés à la poêle', ['viande'], 20, { 'Tortillas de blé': 60, 'Bœuf haché 5 %': 130, 'Cheddar': 20, 'Laitue': 40, 'Cornichons': 30, 'Fromage blanc 0 %': 40, 'Moutarde': 5 },
  ['Étale une fine couche de bœuf haché sur la tortilla, sale et poivre.', 'Pose-la viande contre la poêle très chaude, appuie 3 minutes.', 'Retourne, ajoute le cheddar, 1 minute.', 'Garnis de salade, cornichons et sauce au fromage blanc et moutarde, plie.']],
 ['gyrosbowl', 'Bol façon gyros : poulet grillé et sauce tzatziki', ['viande'], 25, { 'Blanc de poulet': 160, 'Semoule': 50, 'Concombre': 120, 'Tomates': 100, 'Yaourt grec 0 %': 80, 'Oignons': 20, 'Huile d’olive': 3 },
  ['Mélange le poulet avec paprika, origan, ail et citron, saisis-le 10 minutes.', 'Fais gonfler la semoule dans le même volume d’eau bouillante.', 'Râpe la moitié du concombre, presse-le, mélange au yaourt avec ail et citron.', 'Monte le bol avec les crudités et la sauce.']]
].map(([id, nom, tags, min, ing, et]) => { const d = mkPlat('rs-' + id, nom, [...tags, 'reseaux'], min, ing); ETAPES[d.id] = et; return d; });
PLATS.push(...RESEAUX);
/* Plats du quotidien ajoutés le 29/12 */
const QUOTIDIEN = [
 ['bourguignon', 'Bœuf mijoté aux champignons et lardons', ['viande', 'maison'], 150, { 'Bœuf à mijoter': 150, 'Carottes': 100, 'Champignons de Paris': 80, 'Oignons': 50, 'Lardons': 20, 'Vin blanc': 50, 'Pommes de terre': 200 },
  ['Fais dorer le bœuf en cubes avec les lardons et les oignons.', 'Ajoute les carottes, le vin, un bouillon et de l’eau à hauteur.', 'Couvre et laisse mijoter 2 heures à feu doux.', 'Ajoute les champignons 30 minutes avant la fin et cuis les pommes de terre à l’eau à côté.']],
 ['endivesjambon', 'Endives au jambon gratinées', ['viande', 'maison'], 45, { 'Endives': 300, 'Jambon blanc': 90, 'Lait demi-écrémé': 150, 'Farine': 12, 'Beurre': 8, 'Fromage râpé': 25 },
  ['Cuis les endives 20 minutes à la vapeur et presse-les bien.', 'Fais fondre le beurre, ajoute la farine puis le lait, et remue jusqu’à ce que la sauce épaississe.', 'Enroule chaque endive dans le jambon et range-les dans un plat.', 'Nappe de sauce, ajoute le fromage et enfourne 20 minutes à 200 °C.']],
 ['veloutepotiron', 'Velouté de potiron et tartines au jambon', ['viande', 'soir'], 30, { 'Potiron (butternut)': 300, 'Pommes de terre': 80, 'Oignons': 40, 'Crème légère 15 %': 30, 'Pain complet': 60, 'Jambon blanc': 60, 'Emmental': 20 },
  ['Fais revenir l’oignon, ajoute le potiron et la pomme de terre en dés.', 'Couvre d’eau avec un bouillon et cuis 20 minutes.', 'Mixe avec la crème.', 'Passe les tartines jambon-emmental 5 minutes au four et sers avec.']],
 ['risottopotiron', 'Risotto au potiron et au poulet', ['viande'], 40, { 'Riz basmati': 60, 'Potiron (butternut)': 180, 'Blanc de poulet': 120, 'Oignons': 30, 'Parmesan': 15, 'Huile d’olive': 5 },
  ['Fais dorer le poulet en dés, réserve.', 'Fais revenir l’oignon et le potiron en petits dés dans l’huile.', 'Ajoute le riz, puis le bouillon louche par louche pendant 18 minutes.', 'Remets le poulet, ajoute le parmesan et mélange.']],
 ['pouletnormande', 'Poulet à la normande et riz', ['viande', 'maison'], 35, { 'Blanc de poulet': 140, 'Pomme': 80, 'Champignons de Paris': 80, 'Crème légère 15 %': 50, 'Oignons': 30, 'Riz basmati': 60 },
  ['Cuis le riz.', 'Fais dorer le poulet en morceaux avec l’oignon.', 'Ajoute les champignons et la pomme en quartiers, cuis 10 minutes.', 'Verse la crème, laisse épaissir 5 minutes et sers sur le riz.']],
 ['soupeoignon', 'Soupe à l’oignon gratinée au jambon', ['viande', 'soir'], 40, { 'Oignons': 200, 'Beurre': 8, 'Farine': 8, 'Baguette': 50, 'Fromage râpé': 30, 'Jambon blanc': 70 },
  ['Fais fondre les oignons émincés dans le beurre 15 minutes.', 'Saupoudre de farine, ajoute 40 cl d’eau avec un bouillon et cuis 15 minutes.', 'Ajoute le jambon en lanières.', 'Verse dans des bols, pose le pain et le fromage, et gratine 5 minutes.']],
 ['tartethon', 'Tarte au thon, tomate et moutarde', ['poisson', 'maison'], 40, { 'Rouleau de pâte brisée': 60, 'Thon au naturel': 90, 'Tomates': 100, 'Moutarde': 10, 'Fromage râpé': 20, 'Laitue': 50 },
  ['Préchauffe le four à 190 °C et étale la pâte dans le moule.', 'Tartine le fond de moutarde.', 'Répartis le thon émietté, les tomates en rondelles et le fromage.', 'Enfourne 30 minutes et sers avec la salade.']],
 ['tartesaumon', 'Tarte aux poireaux et saumon fumé', ['poisson'], 45, { 'Rouleau de pâte brisée': 55, 'Poireaux': 150, 'Saumon fumé': 60, 'Œufs': 60, 'Crème légère 15 %': 50 },
  ['Fais fondre les poireaux émincés 10 minutes à la poêle.', 'Étale la pâte, garnis de poireaux et de saumon.', 'Bats l’œuf avec la crème et verse.', 'Enfourne 30 minutes à 190 °C.']],
 ['mimosa', 'Œufs mimosa et salade composée', ['vege', 'soir', 'rapide'], 20, { 'Œufs': 180, 'Mayonnaise': 15, 'Fromage blanc 0 %': 40, 'Tomates': 120, 'Laitue': 80, 'Pain complet': 40 },
  ['Cuis les œufs 10 minutes, refroidis-les et coupe-les en deux.', 'Écrase les jaunes avec la mayonnaise et le fromage blanc.', 'Remplis les blancs avec ce mélange.', 'Sers avec la salade, les tomates et le pain.']],
 ['cassoulet', 'Cassoulet express aux saucisses', ['viande', 'maison'], 40, { 'Saucisses de Toulouse': 100, 'Haricots blancs (conserve)': 180, 'Tomates concassées': 120, 'Carottes': 60, 'Oignons': 40, 'Lardons': 20 },
  ['Fais dorer les saucisses et les lardons dans une cocotte.', 'Ajoute l’oignon et les carottes en rondelles.', 'Verse les tomates et les haricots rincés.', 'Laisse mijoter 25 minutes à feu doux.']],
 ['saucisselentilles', 'Saucisses aux lentilles et carottes', ['viande', 'maison'], 40, { 'Saucisses de Toulouse': 100, 'Lentilles vertes': 70, 'Carottes': 100, 'Oignons': 40, 'Moutarde': 10 },
  ['Fais revenir l’oignon et les carottes en dés.', 'Ajoute les lentilles et trois fois leur volume d’eau.', 'Pose les saucisses dessus, couvre et cuis 30 minutes.', 'Sers avec la moutarde.']],
 ['pouletmielcarottes', 'Poulet rôti au miel, carottes et pommes de terre', ['viande', 'maison'], 45, { 'Haut de cuisse de poulet': 160, 'Carottes': 150, 'Pommes de terre': 200, 'Miel': 10, 'Huile d’olive': 5 },
  ['Préchauffe le four à 200 °C.', 'Coupe les légumes et mets-les dans un plat avec l’huile.', 'Pose le poulet dessus et badigeonne de miel.', 'Enfourne 35 minutes en retournant à mi-cuisson.']],
 ['crevettesmangue', 'Crevettes à la mangue, coco et riz', ['poisson', 'rapide'], 20, { 'Crevettes décortiquées': 150, 'Mangue': 80, 'Lait de coco léger': 60, 'Poivrons': 60, 'Riz basmati': 60 },
  ['Cuis le riz.', 'Saisis les poivrons en lanières 5 minutes.', 'Ajoute les crevettes, 3 minutes, puis le lait de coco.', 'Ajoute la mangue en dés hors du feu et sers.']],
 ['saladepouletmangue', 'Salade de poulet, mangue et avocat', ['viande', 'rapide'], 20, { 'Blanc de poulet': 140, 'Mangue': 100, 'Avocat': 50, 'Laitue': 80, 'Riz basmati': 40, 'Sauce soja': 10 },
  ['Cuis le riz et laisse-le tiédir.', 'Saisis le poulet 12 minutes à la poêle puis tranche-le.', 'Coupe la mangue et l’avocat en dés.', 'Assemble avec la salade et la sauce soja.']],
 ['cabmoutarde', 'Cabillaud sauce moutarde et fondue de poireaux', ['poisson'], 30, { 'Dos de cabillaud': 150, 'Poireaux': 180, 'Crème légère 15 %': 40, 'Moutarde': 10, 'Pommes de terre': 200 },
  ['Cuis les pommes de terre 20 minutes à l’eau.', 'Fais fondre les poireaux 12 minutes.', 'Cuis le cabillaud 10 minutes à la poêle couverte.', 'Mélange crème et moutarde, réchauffe et nappe le poisson.']],
 ['saumonparmesan', 'Saumon en croûte de parmesan, haricots verts', ['poisson', 'rapide'], 20, { 'Pavé de saumon': 130, 'Parmesan': 10, 'Chapelure': 10, 'Haricots verts': 200, 'Pommes de terre': 120 },
  ['Préchauffe le four à 200 °C.', 'Mélange parmesan et chapelure, presse sur le saumon.', 'Enfourne 12 minutes.', 'Cuis haricots et pommes de terre à la vapeur.']],
 ['gratinthoncourg', 'Gratin de courgettes au thon', ['poisson', 'soir'], 35, { 'Courgettes': 250, 'Thon au naturel': 90, 'Œufs': 60, 'Crème légère 7 %': 50, 'Fromage râpé': 20 },
  ['Fais revenir les courgettes en rondelles 8 minutes.', 'Étale-les dans un plat avec le thon émietté.', 'Verse l’œuf battu avec la crème, ajoute le fromage.', 'Enfourne 20 minutes à 190 °C.']],
 ['auberparmesane', 'Aubergines à la parmesane', ['vege', 'maison'], 50, { 'Aubergines': 300, 'Tomates concassées': 150, 'Mozzarella light': 90, 'Parmesan': 20, 'Huile d’olive': 5 },
  ['Coupe les aubergines en tranches, huile-les et passe-les 20 minutes au four à 200 °C.', 'Alterne aubergines, tomate et mozzarella dans un plat.', 'Termine par le parmesan.', 'Enfourne 20 minutes jusqu’à ce que ce soit doré.']],
 ['amatriciana', 'Spaghetti façon amatriciana', ['viande', 'pates', 'rapide'], 20, { 'Spaghetti complets': 80, 'Bacon 3 %': 60, 'Tomates concassées': 150, 'Oignons': 30, 'Parmesan': 15 },
  ['Fais cuire les pâtes.', 'Fais dorer le bacon avec l’oignon.', 'Ajoute les tomates et laisse réduire 10 minutes.', 'Mélange avec les pâtes et parsème de parmesan.']],
 ['patessaumonfume', 'Pâtes au saumon fumé et épinards', ['poisson', 'pates', 'rapide'], 15, { 'Pâtes': 75, 'Saumon fumé': 60, 'Épinards': 120, 'Fromage frais léger': 40 },
  ['Cuis les pâtes, garde un peu d’eau de cuisson.', 'Fais tomber les épinards à la poêle.', 'Ajoute le fromage frais et un peu d’eau de cuisson.', 'Mélange avec les pâtes et le saumon en lanières.']],
 ['shawarma', 'Poulet façon shawarma en pita', ['viande'], 25, { 'Haut de cuisse de poulet': 150, 'Pain pita': 80, 'Yaourt grec 0 %': 60, 'Tomates': 80, 'Concombre': 80, 'Oignons': 30 },
  ['Mélange le poulet avec cumin, paprika, ail et citron.', 'Saisis-le 12 minutes à la poêle puis émince-le.', 'Mélange le yaourt avec ail et herbes.', 'Garnis la pita de poulet, crudités et sauce.']],
 ['bowlmexicain', 'Bol mexicain au bœuf et avocat', ['viande'], 25, { 'Bœuf haché 5 %': 120, 'Riz basmati': 50, 'Haricots rouges (conserve)': 60, 'Maïs (conserve)': 40, 'Tomates': 80, 'Avocat': 40 },
  ['Cuis le riz.', 'Fais dorer le bœuf avec cumin et paprika.', 'Réchauffe les haricots et le maïs.', 'Monte le bol avec les tomates et l’avocat en dés.']],
 ['galettescourg', 'Galettes de courgettes et feta, salade', ['vege', 'soir'], 30, { 'Courgettes': 250, 'Œufs': 120, 'Feta': 40, 'Farine': 30, 'Laitue': 60, 'Fromage blanc 0 %': 60 },
  ['Râpe les courgettes, sale et presse-les fort.', 'Mélange avec les œufs, la farine et la feta.', 'Cuis des petits tas 4 minutes par face à la poêle.', 'Sers avec la salade et le fromage blanc aux herbes.']],
 ['croqthon', 'Croquettes de thon et pommes de terre', ['poisson', 'enfants'], 35, { 'Thon au naturel': 100, 'Pommes de terre': 200, 'Œufs': 60, 'Chapelure': 20, 'Laitue': 60, 'Huile d’olive': 5 },
  ['Cuis les pommes de terre et écrase-les.', 'Mélange avec le thon et l’œuf.', 'Forme des croquettes et roule-les dans la chapelure.', 'Dore-les 4 minutes par face et sers avec la salade.']],
 ['porccaramel', 'Porc au caramel et riz', ['viande'], 35, { 'Filet mignon de porc': 140, 'Miel': 15, 'Sauce soja': 15, 'Oignons': 40, 'Carottes': 80, 'Riz basmati': 60 },
  ['Cuis le riz.', 'Fais dorer le porc en cubes avec l’oignon et les carottes.', 'Ajoute miel, sauce soja, ail et un peu d’eau.', 'Laisse réduire 10 minutes jusqu’à ce que la sauce nappe.']],
 ['boulettessuedoises', 'Boulettes à la suédoise et purée', ['viande', 'enfants'], 40, { 'Bœuf haché 5 %': 130, 'Pommes de terre': 250, 'Lait demi-écrémé': 80, 'Crème légère 15 %': 40, 'Oignons': 30, 'Haricots verts': 100 },
  ['Mélange la viande avec l’oignon râpé et forme des boulettes.', 'Dore-les 10 minutes puis ajoute la crème.', 'Cuis les pommes de terre et écrase-les avec le lait.', 'Sers avec les haricots verts.']],
 ['dahlpotiron', 'Dahl de lentilles, pois chiches et potiron', ['vege'], 35, { 'Lentilles corail': 45, 'Pois chiches (conserve)': 100, 'Potiron (butternut)': 200, 'Lait de coco léger': 60, 'Tomates concassées': 100, 'Oignons': 40, 'Riz basmati': 50 },
  ['Fais revenir l’oignon avec du curry.', 'Ajoute les lentilles, le potiron en dés, les tomates, le lait de coco et un verre d’eau.', 'Cuis 20 minutes puis ajoute les pois chiches.', 'Sers avec le riz.']],
 ['courgechevre', 'Courge rôtie, quinoa et chèvre', ['vege'], 40, { 'Potiron (butternut)': 250, 'Quinoa': 45, 'Pois chiches (conserve)': 100, 'Chèvre (bûche)': 40, 'Noix': 15, 'Roquette': 30, 'Huile d’olive': 5 },
  ['Rôtis le potiron en dés 30 minutes à 200 °C.', 'Cuis le quinoa et rince les pois chiches.', 'Mélange avec la roquette et l’huile.', 'Ajoute le chèvre et les noix.']],
 ['saladeendives', 'Salade d’endives, jambon, noix et chèvre', ['viande', 'rapide', 'soir'], 10, { 'Endives': 200, 'Jambon blanc': 90, 'Noix': 15, 'Chèvre (bûche)': 30, 'Pomme': 80, 'Pain complet': 40, 'Moutarde': 8 },
  ['Émince les endives et la pomme.', 'Coupe le jambon en lanières.', 'Ajoute les noix et le chèvre.', 'Assaisonne avec moutarde et vinaigre, sers avec le pain.']]
].map(([id, nom, tags, min, ing, et]) => { const d = mkPlat('qt-' + id, nom, tags, min, ing); ETAPES[d.id] = et; return d; });
PLATS.push(...QUOTIDIEN);
/* Recettes faciles et gourmandes, peu de légumes, souvent à l’air fryer (29/12) */
const FACILES = [
 ['fritesair', 'Frites maison à l’air fryer et steak haché', ['viande'], 30, { 'Pommes de terre': 250, 'Huile d’olive': 5, 'Bœuf haché 5 %': 130 },
  ['Coupe les pommes de terre en bâtonnets, rince-les et sèche-les bien.', 'Mélange avec l’huile et du sel.', 'Cuis 20 minutes à 200 °C à l’air fryer en secouant à mi-cuisson.', 'Cuis le steak 3 à 5 minutes par face.']],
 ['bacondoeuf', 'Allumettes de bacon, œufs au plat et pain grillé', ['viande'], 10, { 'Bacon 3 %': 80, 'Œufs': 120, 'Pain complet': 60, 'Beurre': 5 },
  ['Coupe le bacon en allumettes et fais-les dorer à la poêle.', 'Casse les œufs par-dessus avec le beurre.', 'Cuis 3 minutes à couvert.', 'Sers avec le pain grillé.']],
 ['fritescheddar', 'Frites chargées express : bacon, cheddar et œuf', ['viande'], 20, { 'Frites surgelées au four': 180, 'Bacon 3 %': 70, 'Cheddar': 20, 'Œufs': 60 },
  ['Cuis les frites 15 minutes à l’air fryer à 200 °C.', 'Fais dorer le bacon en allumettes.', 'Ajoute cheddar et bacon sur les frites, 2 minutes de plus.', 'Pose l’œuf au plat dessus.']],
 ['wrapoeuf', 'Wrap hack : omelette, jambon et fromage en une poêle', ['viande'], 10, { 'Œufs': 120, 'Tortillas de blé': 60, 'Jambon blanc': 45, 'Fromage râpé': 15 },
  ['Bats les œufs et verse-les dans la poêle chaude.', 'Pose la tortilla sur les œufs encore baveux, puis retourne le tout.', 'Ajoute jambon et fromage.', 'Plie et dore 1 minute par face.']],
 ['tendersair', 'Tenders croustillants à l’air fryer et frites', ['viande'], 30, { 'Blanc de poulet': 140, 'Chapelure': 20, 'Œufs': 30, 'Frites surgelées au four': 150, 'Sauce barbecue': 15 },
  ['Coupe le poulet en lanières.', 'Passe-les dans l’œuf battu puis la chapelure.', 'Cuis à l’air fryer 12 minutes à 200 °C en retournant à mi-cuisson.', 'Cuis les frites ensuite 12 minutes et sers avec la sauce.']],
 ['cordonfrites', 'Cordon bleu et frites à l’air fryer', ['viande'], 20, { 'Cordon bleu': 130, 'Frites surgelées au four': 150, 'Œufs': 60 },
  ['Mets le cordon bleu à l’air fryer 8 minutes à 190 °C.', 'Retourne-le et ajoute les frites.', 'Cuis encore 12 minutes en secouant les frites.', 'Cuis un œuf au plat à la poêle et pose-le dessus.']],
 ['nuggetsexpress', 'Nuggets maison express', ['viande'], 25, { 'Haché de poulet': 160, 'Fromage râpé': 20, 'Chapelure': 25, 'Sauce barbecue': 15 },
  ['Mélange le poulet haché et le fromage.', 'Forme des nuggets et roule-les dans la chapelure.', 'Cuis 12 minutes à l’air fryer à 190 °C.', 'Sers avec la sauce.']],
 ['coquillettes', 'Coquillettes jambon fromage', ['viande', 'pates'], 15, { 'Pâtes': 80, 'Jambon blanc': 90, 'Fromage râpé': 25, 'Beurre': 5 },
  ['Cuis les pâtes.', 'Coupe le jambon en dés.', 'Égoutte, ajoute beurre, fromage et jambon.', 'Mélange jusqu’à ce que ce soit fondant.']],
 ['patesbacon', 'Pâtes crémeuses bacon et parmesan en une casserole', ['viande', 'pates'], 15, { 'Pâtes': 75, 'Bacon 3 %': 70, 'Crème légère 15 %': 40, 'Parmesan': 10 },
  ['Fais dorer le bacon dans la casserole.', 'Ajoute les pâtes et de l’eau à hauteur.', 'Cuis en remuant jusqu’à absorption.', 'Ajoute la crème et le parmesan.']],
 ['rizbaconoeuf', 'Riz sauté bacon et œuf', ['viande'], 15, { 'Riz basmati': 65, 'Bacon 3 %': 70, 'Œufs': 120, 'Sauce soja': 10 },
  ['Cuis le riz.', 'Fais dorer le bacon.', 'Ajoute les œufs et brouille-les.', 'Ajoute le riz et la sauce soja, fais sauter 2 minutes.']],
 ['croqueair', 'Croque-monsieur à l’air fryer', ['viande'], 10, { 'Pain de mie': 70, 'Jambon blanc': 60, 'Emmental': 30, 'Beurre': 5 },
  ['Garnis le pain de jambon et de fromage.', 'Beurre légèrement l’extérieur.', 'Cuis 6 minutes à 190 °C à l’air fryer, retourne à mi-cuisson.']],
 ['pizzapain', 'Pizza pain express au chorizo', ['viande'], 15, { 'Baguette': 80, 'Tomates concassées': 60, 'Mozzarella': 50, 'Chorizo': 20, 'Jambon blanc': 30 },
  ['Ouvre la baguette en deux.', 'Étale la tomate, puis le jambon, le chorizo et la mozzarella.', 'Cuis 8 minutes au four ou à l’air fryer à 200 °C.']],
 ['saucissesair', 'Saucisses et potatoes à l’air fryer', ['viande'], 30, { 'Saucisses de Toulouse': 120, 'Pommes de terre': 220, 'Fromage blanc 0 %': 80, 'Moutarde': 10 },
  ['Coupe les pommes de terre en quartiers, ajoute des épices.', 'Cuis 10 minutes à 200 °C.', 'Ajoute les saucisses piquées.', 'Cuis encore 15 minutes en retournant.', 'Mélange fromage blanc et moutarde pour la sauce.']],
 ['burgerexpress', 'Cheeseburger maison en 15 minutes', ['viande'], 15, { 'Pain à burger': 70, 'Bœuf haché 5 %': 130, 'Cheddar': 20, 'Sauce burger': 15, 'Cornichons': 20 },
  ['Forme un steak fin.', 'Cuis-le 3 à 5 minutes par face puis pose le cheddar.', 'Toaste le pain.', 'Monte avec la sauce et les cornichons.']],
 ['hotdogair', 'Hot-dog gratiné à l’air fryer', ['viande'], 10, { 'Pain à hot-dog': 70, 'Saucisses de Strasbourg': 100, 'Emmental': 25, 'Moutarde': 8 },
  ['Mets la saucisse dans le pain avec la moutarde.', 'Couvre de fromage.', 'Cuis 6 minutes à 180 °C à l’air fryer.']],
 ['tacosfacile', 'French tacos maison sans friteuse', ['viande'], 20, { 'Tortillas de blé': 70, 'Haché de poulet': 120, 'Frites surgelées au four': 70, 'Cheddar': 20, 'Sauce burger': 10 },
  ['Cuis les frites à l’air fryer.', 'Fais dorer le poulet haché avec des épices.', 'Garnis la tortilla de viande, frites, cheddar et sauce.', 'Plie et dore 2 minutes par face.']],
 ['quesabacon', 'Quesadilla bacon cheddar', ['viande'], 10, { 'Tortillas de blé': 70, 'Bacon 3 %': 60, 'Cheddar': 30 },
  ['Fais dorer le bacon.', 'Garnis la tortilla de cheddar et de bacon.', 'Plie et dore 2 minutes par face.']],
 ['gnocchiair', 'Gnocchis croustillants à l’air fryer et poulet', ['viande'], 20, { 'Gnocchis': 150, 'Blanc de poulet': 130, 'Parmesan': 10, 'Huile d’olive': 5 },
  ['Mélange gnocchis, poulet en dés, huile et épices.', 'Cuis 15 minutes à 200 °C à l’air fryer en secouant deux fois.', 'Ajoute le parmesan.']],
 ['pdtcrousty', 'Pommes de terre écrasées au fromage et lardons', ['viande'], 35, { 'Pommes de terre': 250, 'Lardons': 40, 'Fromage râpé': 30, 'Jambon blanc': 45 },
  ['Cuis les pommes de terre à l’eau 20 minutes.', 'Écrase-les à plat sur la plaque de l’air fryer.', 'Ajoute lardons, jambon et fromage.', 'Cuis 10 minutes à 200 °C.']],
 ['painperdusale', 'Pain perdu salé jambon fromage', ['viande'], 15, { 'Pain de mie': 70, 'Œufs': 60, 'Lait demi-écrémé': 50, 'Jambon blanc': 60, 'Emmental': 20 },
  ['Fais un sandwich jambon fromage.', 'Trempe-le dans l’œuf battu avec le lait.', 'Dore 3 minutes par face à la poêle.']],
 ['poisspane', 'Poisson pané maison et frites', ['poisson'], 25, { 'Dos de cabillaud': 140, 'Chapelure': 25, 'Œufs': 30, 'Frites surgelées au four': 150, 'Mayonnaise': 10 },
  ['Coupe le poisson en bâtonnets.', 'Passe-les dans l’œuf puis la chapelure.', 'Cuis 10 minutes à 200 °C à l’air fryer.', 'Cuis les frites et sers avec la mayonnaise.']],
 ['boulettesfromage', 'Boulettes au cœur fondant et pâtes', ['viande', 'pates'], 25, { 'Bœuf haché 5 %': 120, 'Mozzarella': 30, 'Pâtes': 70, 'Tomates concassées': 100 },
  ['Enferme un cube de mozzarella dans chaque boulette.', 'Cuis 12 minutes à l’air fryer à 190 °C : les boulettes doivent être cuites à cœur, plus rien de rose.', 'Cuis les pâtes et réchauffe la tomate.', 'Mélange le tout.']]
].map(([id, nom, tags, min, ing, et]) => { const d = mkPlat('fc-' + id, nom, [...tags, 'facile'], min, ing); ETAPES[d.id] = et; return d; });
PLATS.push(...FACILES);
/* leurs étapes et temps de cuisson sont écrits pour cette viande : pas de « viande au choix » (poulet saisi 2 minutes) */
FACILES.forEach(d => VNON.add(d.id));
const DESSERT_ID = new Map(); // les desserts protéinés s'ouvrent comme un plat
const byId = id => { if (typeof id !== 'string') return undefined; if (DESSERT_ID.has(id)) return DESSERT_ID.get(id); const i = id.indexOf('~'); if (i < 0) return allPlats().find(x => x.id === id); const b = PLATS.find(x => x.id === id.slice(0, i)); return echange(variante(b, id.slice(i + 1)) || b); };
PLATS.forEach(vInit);
const baseOf = id => String(id || '').split('~')[0];
/* étapes : on remplace la viande du plat de départ par celle choisie, avec un conseil de cuisson en premier */
/* Steak ou boulettes dont le bœuf est remplacé par du poulet ou du porc haché : les temps écrits pour le bœuf ne suffisent pas */
function etapesOf(d) {
 if (!d) return []; if (d.mine) return S().mxpl?.[d.mine]?.et || [];
 const L = etapesPlat(d), cru = Object.keys(echange(d).ing).some(n => /^Haché de (poulet|porc)$/.test(n));
 return cru && L.some(e => /steak|boulette/i.test(e)) ? ['Poulet ou porc haché : cuis-le bien à cœur, plus rien de rose, même si c’est plus long qu’indiqué.', ...L] : L;
}
function etapesPlat(d) {
 const L = ETAPES[d.base || d.id] || []; if (!d.vf || d.v === d.v0) return L;
 const x = VOPT[d.vf][d.v], le = x.le, bare = x.le.replace(/^(le|la|les)\s/, ''), fem = /^(la|les)\s/.exec(le)?.[1];
 const art = a => !a ? bare : /^(du|de la)$/i.test(a) ? `${fem === 'les' ? 'des' : fem === 'la' ? 'de la' : 'du'} ${bare}` : le;
 const out = L.map(e => { let hit = false; const r = e.replace(/\b(?:(le|la|du|de la|les)\s+)?(poulet|dinde|bœuf|porc|filet mignon|hauts de cuisse)(\s+hach[ée]e?)?(?![a-zàâçéèêëîïôûùüÿœ])/gi, (_, a) => { hit = true; return art(a); });
  return hit && fem ? r.replace(/(\w)-le\b/g, `$1-${fem}`) : r; });
 const tip = d.v === 'boeuf' && d.min > 25 ? 'Avec du bœuf : laisse mijoter 10 minutes de plus, il sera plus fondant.' : x.tip;
 return tip ? [tip, ...out] : out;
}
/* viande proposée par défaut : celle du plat, sauf si quelqu'un de la semaine ne la mange pas */
function vDefaut(d, who) {
 if (!d?.vf) return d;
 for (const o of [d.v0, ...d.vopts.filter(x => x !== d.v0)]) { const v = variante(d, o); if (v && !refus(v, who).length) return v; }
 return d;
}
const FILTRES = [['tout', 'Tous'], ['plaisir', 'Plaisir'], ['reseaux', 'Vus sur les réseaux'], ['nos', 'Mon livre'], ['maison', 'Classiques maison'], ['enfants', 'Les enfants aiment'], ['revisite', 'Revisites légères'], ['tendance', 'Tendance'], ['vchoix', 'Viande au choix'], ['mine', 'Mes plats'], ['rapide', 'Rapides'], ['cinq', '5 ingrédients max'], ['prot', 'Protéinés'], ['soir', 'Soirs légers'], ['leger', 'Légers'], ['vege', 'Végétariens'], ['vegan', 'Vegan'], ['diab', 'Diabète'], ['sg', 'Sans gluten'], ['viande', 'Viande'], ['poisson', 'Poisson'], ['sanspates', 'Sans pâtes']];

/* Semaine préparée : du lundi au vendredi. Le week-end, on prépare la semaine suivante. */
function curWeek() { const d = new Date(), w = d.getDay(); d.setDate(d.getDate() + (w === 0 ? 1 : w === 6 ? 2 : 1 - w)); return ymd(d); }
/* Semaine affichée dans Repas et Courses : celle en cours ou une des 3 suivantes, pour préparer à l'avance.
   Gardée sur l'appareil (tf_wksel) ; une semaine passée est oubliée toute seule. */
const nwk = () => Math.max(4, crs().n * 2); // courses toutes les 3 ou 4 semaines : on peut choisir ses plats plus loin
const addWk = (wk, n) => { const d = new Date(wk + 'T12:00'); d.setDate(d.getDate() + 7 * n); return ymd(d); };
/* Lundi de la semaine du calendrier. Le week-end, curWeek est déjà la suivante : celle qui se termine reste
   accessible (repas du samedi et du dimanche, liste en cours) si elle a des plats ou avec le planning midi et soir. */
const lundi = () => { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ymd(d); };
function finie() { const w = lundi(); if (w === curWeek()) return ''; const r = S().mxmp?.[w] || {}; return orgG() || arr(r.d).length || Object.keys(r.g || {}).length ? w : ''; }
const semaines = () => [finie(), ...Array.from({ length: nwk() }, (_, i) => addWk(curWeek(), i))].filter(Boolean);
function weekKey() { const c = curWeek(); let v = ''; try { v = localStorage.getItem('tf_wksel') || ''; } catch {} return /^\d{4}-\d\d-\d\d$/.test(v) && (v === finie() || (v > c && v <= addWk(c, nwk() - 1))) ? v : c; }
function setWeek(wk) { try { wk && wk !== curWeek() ? localStorage.setItem('tf_wksel', wk) : localStorage.removeItem('tf_wksel'); } catch {} }
const wkOff = wk => Math.round((new Date(wk + 'T12:00') - new Date(curWeek() + 'T12:00')) / 6048e5);
/* « Cette semaine » = la semaine du jour (le week-end, on est déjà sur la suivante) */
function wkNom(wk) { const t = new Date(), w = t.getDay(); t.setDate(t.getDate() - (w === 0 ? 6 : w - 1)); const n = Math.round((new Date(wk + 'T12:00') - new Date(ymd(t) + 'T12:00')) / 6048e5); return n <= 0 ? 'Cette semaine' : n === 1 ? 'Semaine prochaine' : `Dans ${n} semaines`; }
/* Dernier jour affiché : dimanche avec le planning midi et soir, vendredi en meal prep (5 jours de plats) */
const finSem = () => orgG() ? 6 : 4;
function wkDates(wk) { const a = new Date(wk + 'T12:00'), b = new Date(a); b.setDate(b.getDate() + finSem()); const m = x => x.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', ''); return a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${m(b)}` : `${a.getDate()} ${m(a)} – ${b.getDate()} ${m(b)}`; }
function weekSel(where) {
 const c = curWeek(), sel = weekKey();
 return `<div class="tf-wsel" role="group" aria-label="Choisir la semaine${where === 'courses' ? ' de la liste' : ''}" data-noelastic>${semaines().map(wk => { const on = wk === sel, n = (S().mxmp?.[wk]?.d || []).filter(byId).length, nom = wkNom(wk);
  return `<button data-rp="wk" data-v="${wk}" class="${on ? 'on' : ''}" aria-pressed="${on}" aria-label="${nom}, du ${wkDates(wk)}${n ? `, ${n} plat${n > 1 ? 's' : ''} choisi${n > 1 ? 's' : ''}` : ''}"><b>${nom === 'Semaine prochaine' ? 'Prochaine' : nom.replace(/semaines?$/, 'sem.')}${n ? `<span class="tf-wn" aria-hidden="true">${n}</span>` : ''}</b><small>${wkDates(wk)}</small></button>`; }).join('')}</div>`;
}
/* ---------- Jour et rythme des courses ----------
   mxcrs = { j: jour (0 dimanche … 6 samedi), n: 1 à 4 semaines, a: date d'un jour de courses (ymd, fixe le rythme) } — réglage du foyer.
   Sans réglage ou chaque semaine : une liste par semaine, comme avant. Toutes les 2 à 4 semaines : une seule liste pour toutes les
   semaines dont le jour de cuisine tombe entre deux courses. Les coches et retraits sont rangés sous le premier lundi de la période. */
const JS7 = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const dnum = v => Math.round(new Date(v + 'T12:00') / 864e5);
const addD = (v, n) => { const d = new Date(v + 'T12:00'); d.setDate(d.getDate() + n); return ymd(d); };
function crs() { const c = S().mxcrs || {}, j = +c.j, n = +c.n; const ok = Number.isInteger(j) && j >= 0 && j <= 6 && c.j !== undefined && c.j !== null && c.j !== '';
 return { set: ok, j: ok ? j : null, n: [1, 2, 3, 4].includes(n) ? n : 1, a: /^\d{4}-\d\d-\d\d$/.test(c.a || '') ? c.a : null }; }
const prepJ = () => window.RG?.get?.().prep === 'sam' ? 6 : 0;
const cookDay = wk => addD(wk, prepJ() === 6 ? -2 : -1);
// date des courses qui servent à cuisiner ce jour-là (la dernière avant, ou le jour même)
function tripOf(day) { const c = crs(); if (!c.set || c.n < 2) return null; const a = c.a || ancre(c.j); const L = 7 * c.n, k = Math.floor((dnum(day) - dnum(a)) / L); return addD(a, k * L); }
// prochain jour j à partir d'aujourd'hui (aujourd'hui compris)
function ancre(j) { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + ((j - d.getDay() + 7) % 7)); return ymd(d); }
/* Période de courses d'une semaine : { key: 1er lundi, weeks: [lundis], t: date des courses } */
function periode(wk) {
 const T = tripOf(cookDay(wk)); if (!T) return { key: wk, weeks: [wk], t: null };
 const weeks = []; for (let i = -4; i <= 4; i++) { const w = addWk(wk, i); if (tripOf(cookDay(w)) === T) weeks.push(w); }
 return { key: weeks[0], weeks, t: T };
}
const jourCourt = v => new Date(v + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').replace(/^./, c => c.toUpperCase());
const er = t => t.replace(/(^|\s)1 (?=[a-zé])/g, '$11er '); // « 1er janvier »
const jourLong = v => er(new Date(v + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }));
const rythme = c => c.n === 1 ? `chaque ${JS7[c.j]}` : `le ${JS7[c.j]}, toutes les ${c.n} semaines`;
function perDates(pr) { const a = new Date(pr.weeks[0] + 'T12:00'), b = new Date(addD(pr.weeks[pr.weeks.length - 1], finSem()) + 'T12:00'), m = x => x.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).replace('.', ''); return er(`du ${m(a)} au ${m(b)}`); }
/* Sélecteur des courses quand on les fait toutes les 2 à 4 semaines : la période en cours et la suivante */
function tripSel() {
 const p0 = periode(curWeek()), p1 = periode(addWk(p0.weeks[p0.weeks.length - 1], 1)), sel = periode(weekKey()).key, f = finie(), pf = f && periode(f);
 const choix = [...(pf && pf.key !== p0.key ? [[pf, f, 'En cours']] : []), [p0, curWeek(), dnum(p0.t) < dnum(ymd(new Date())) ? 'En cours' : 'Prochaines'], [p1, p1.key, 'Les suivantes']];
 return `<div class="tf-wsel tf-tsel" role="group" aria-label="Choisir les courses" data-noelastic>${choix.map(([pr, v, nom]) => { const on = pr.key === sel, n = pr.weeks.reduce((a, w) => a + (S().mxmp?.[w]?.d || []).filter(byId).length, 0);
  return `<button data-rp="wk" data-v="${v}" class="${on ? 'on' : ''}" aria-pressed="${on}" aria-label="Courses ${nom.toLowerCase()} : ${jourLong(pr.t)}, plats ${perDates(pr)}${n ? `, ${n} plat${n > 1 ? 's' : ''}` : ''}"><b>${nom} · ${jourCourt(pr.t)}${n ? `<span class="tf-wn" aria-hidden="true">${n}</span>` : ''}</b><small>Plats ${perDates(pr)}</small></button>`; }).join('')}</div>`;
}
/* Feuille de réglage : jour, rythme, et (toutes les 2+ semaines) la date des prochaines courses */
let CRS = null;
function openCrs() {
 const c = crs(), td = ymd(new Date()), j = c.set ? c.j : 6; let a = ancre(j);
 if (c.set && c.n > 1) { const t = tripOf(td); a = t === td ? t : addD(t, 7 * c.n); }
 CRS = { j, n: c.n, a };
 lastFocus = document.activeElement;
 document.body.insertAdjacentHTML('beforeend', `<div id="rpm" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet tf-crs" role="dialog" aria-modal="true" aria-labelledby="rpmt"></div></div>`);
 crsSheet(); $('#rpm [data-rp=close]')?.focus();
}
function crsSheet() {
 const s = $('#rpm .sheet'); if (!s || !CRS) return;
 const { j, n } = CRS, prochs = Array.from({ length: n }, (_, i) => addD(ancre(j), 7 * i));
 if (!prochs.includes(CRS.a)) CRS.a = prochs[0];
 const fin = addD(CRS.a, 7 * n - 1);
 s.innerHTML = `<div class="row" style="justify-content:space-between;align-items:center"><h3 id="rpmt" style="margin:0">Mes courses</h3><button class="s" data-rp="close">Fermer</button></div>
 <p class="mut" style="margin:6px 0 0;font-size:var(--t-s)">Ta liste suit ton rythme : elle contient tout ce qu’il faut jusqu’aux courses suivantes.</p>
 <p class="tf-lab">Je fais mes courses le</p>
 <div class="chips tf-crsj" style="flex-wrap:wrap" role="group" aria-label="Jour des courses">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button data-rp="crsj" data-v="${d}" class="${j === d ? 'on' : ''}" aria-pressed="${j === d}" aria-label="${JS7[d]}">${JS7[d].slice(0, 3).replace(/^./, c => c.toUpperCase())}</button>`).join('')}</div>
 <p class="tf-lab">À quel rythme ?</p>
 <div class="seg tf-crsn" role="group" aria-label="Rythme des courses">${[[1, 'Chaque semaine'], [2, '2 sem.'], [3, '3 sem.'], [4, '4 sem.']].map(([v, l]) => `<button data-rp="crsn" data-v="${v}" class="${n === v ? 'on' : ''}" aria-pressed="${n === v}"${v > 1 ? ` aria-label="Toutes les ${v} semaines"` : ''}>${l}</button>`).join('')}</div>
 ${n > 1 ? `<p class="tf-lab">Prochaines courses</p><div class="chips" style="flex-wrap:wrap" role="group" aria-label="Date des prochaines courses">${prochs.map(d => `<button data-rp="crsa" data-v="${d}" class="${CRS.a === d ? 'on' : ''}" aria-pressed="${CRS.a === d}">${jourCourt(d)}</button>`).join('')}</div>` : ''}
 <div class="tf-crsr" role="status">${n > 1 ? `Une seule liste pour ${n} semaines de plats : tes courses du ${jourLong(CRS.a)} couvrent tout jusqu’au ${jourLong(fin)}.` : `Une liste par semaine, à faire chaque ${JS7[j]}.`}${n > 1 ? `<small>La viande et le poisson des semaines suivantes sont signalés « à congeler ».</small>` : ''}</div>
 <div class="tf-trib"><button class="p big" data-rp="crsok">Enregistrer</button>${crs().set ? `<button class="tf-implnk" data-rp="crsdel">Ne plus suivre de jour</button>` : ''}</div>`;
}
const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];
const arr = v => Array.isArray(v) ? v.filter(x => typeof x === 'string' && x) : [];
const profils = () => Object.entries(S().mxp || {}).map(([id, p]) => ({ id, name: p?.name || 'Profil', auto: p?.part === 'auto' && +p?.targets?.kcal > 0, kcal: +p?.targets?.kcal || 0, part: +p?.part || 1, nogo: arr(p?.nogo), non: arr(p?.non), aime: arr(p?.aime) }))
 .concat(enfants()).filter(p => p.name);
/* Enfants du foyer : mxk.<id> = { name, an (année de naissance), part (choisie, sinon selon l'âge), nogo, non, aime }.
   Pas de compte, pas de journal, aucun chiffre : seulement leur part dans les plats et dans la liste. */
const kidAge = an => Math.max(0, new Date().getFullYear() - (+an || new Date().getFullYear()));
const kidPart = age => age <= 5 ? 0.5 : age <= 10 ? 0.7 : age <= 14 ? 0.9 : 1;
const KPARTS = [[0.5, 'La moitié d’un adulte'], [0.7, 'Un peu moins qu’un adulte (70 %)'], [0.9, 'Presque comme un adulte (90 %)'], [1, 'Comme un adulte']];
const partTxt = v => v === 1 ? 'comme un adulte' : v === 0.5 ? 'la moitié d’un adulte' : `${Math.round(v * 100)} % d’un adulte`;
const enfants = () => Object.entries(S().mxk || {}).filter(([, k]) => k?.name).map(([id, k]) => { const age = kidAge(k.an); return { id, kid: true, age, an: +k.an, pchoix: +k.part || 0, name: k.name, auto: false, kcal: 0, part: +k.part || kidPart(age), nogo: arr(k.nogo), non: arr(k.non), aime: arr(k.aime) }; });
const pkey = p => (p.kid ? 'mxk.' : 'mxp.') + p.id;
/* Goûts de chacun : régimes (cases), aliments qu'il n'aime pas et aliments qu'il adore (texte libre).
   mxp.<profil>.nogo = ['poisson' | 'viande' | 'pates' | 'vegetarien' | 'lactose']  mxp.<profil>.non / .aime = ['champignons', 'poulet'…] */
const GOUTS = [['halal', 'Halal'], ['vegetarien', 'Végétarien'], ['vegan', 'Vegan'], ['diabete', 'Diabète'], ['gluten', 'Sans gluten'], ['viande', 'Pas de viande'], ['poisson', 'Pas de poisson'], ['pates', 'Pas de pâtes'], ['lactose', 'Sans lactose'], ['epice', 'Pas épicé']];
const LAIT = /mascarpone|pate a tartiner|yaourt(?! au soja)|skyr|creme|fromage|feta|mozzarella|ricotta|cottage|emmental|whey|lait(?! de (coco|soja))|beurre(?! de cacahuete)/;
const PORC = /porc|saucisses de (toulouse|strasbourg)|jambon|bacon|lardon|chorizo|saucisson|rillette|vin blanc|vin rouge/;
const nrm = t => slug(t).replace(/-/g, ' ');
/* le mot tapé (« champignon ») retrouve l'ingrédient ou le nom du plat, au singulier comme au pluriel */
const touche = (d, mot) => { const w = nrm(mot).replace(/s$/, ''); if (w.length < 3) return false; return [d.nom, ...Object.keys(d.ing)].some(x => ` ${nrm(x)}`.includes(` ${w}`)); }; // début de mot : « œuf » ne doit pas écarter le bœuf
const halalSemaine = () => { const w = plan()?.who || []; return profils().some(p => w.includes(p.id) && p.nogo.includes('halal')); };
/* Diabète : seulement les plats « glucides maîtrisés » ; le repas plaisir du week-end reste un écart choisi.
   Petits-déj et collations notés à la main (sans ingrédients) : régime inconnu, jamais bloqués. */
const regimeOk = (t, d) => t === 'vegan' ? d.perso || d.tags.includes('vegan') : t === 'diabete' ? d.perso || String(d.id).startsWith('pl-') || d.tags.includes('diab') : t === 'gluten' ? d.perso || d.tags.includes('sg') : true;
const bloque = (p, d) => p.nogo.some(t => t === 'vegan' || t === 'diabete' || t === 'gluten' ? !regimeOk(t, d) : t === 'halal' ? [d.nom, ...Object.keys(d.ing)].some(n => PORC.test(nrm(n))) : t === 'vegetarien' ? d.tags.includes('viande') || d.tags.includes('poisson') : t === 'lactose' ? Object.keys(d.ing).some(n => LAIT.test(nrm(n))) : d.tags.includes(t)) || p.non.some(m => touche(d, m));
const refus = (d, who) => profils().filter(p => who.includes(p.id) && bloque(p, d)).map(p => p.name);
const fans = (d, who) => profils().filter(p => who.includes(p.id) && p.aime.some(m => touche(d, m))).map(p => p.name);
/* Planning par défaut : tant qu'on n'a pas choisi « Meal prep » (mxorg.m = 'prep') et qu'aucune semaine de meal prep n'existe, la page Repas est le planning de la semaine. */
const orgG = () => { const m = S().mxorg?.m; if (m) return m === 'grille'; return true; };
/* Notre planning (mxorg.m = 'grille') : chaque midi et chaque soir du lundi au dimanche reçoit un plat choisi à la main.
   mxmp.<lundi>.g = { l0: id (lundi midi), d0: id (lundi soir), … l6, d6 }. Le plat du midi peut durer 2 jours (préparé une fois). */
const GK = [0, 1, 2, 3, 4, 5, 6].flatMap(i => ['l' + i, 'd' + i]);
const J7 = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
/* Semaine choisie en meal prep, jamais passée par le planning : ses plats sont posés sur les midis (et les soirs) du lundi au vendredi, sans rien perdre */
function versGrille(r) {
 const L = (r.d || []).filter(byId); if (!L.length) return {};
 const both = r.c === 'both' || L.length > 7, ks = both ? GK : GK.filter(k => k[0] === 'l'), sl = slots({ d: L, c: both ? 'both' : 'midi' });
 return Object.fromEntries(sl.slice(0, ks.length).map((id, i) => [ks[i], id]));
}
function plan(w) {
 const wk = w || weekKey(), r = S().mxmp?.[wk] || {}, ps = profils();
 const who = (r.who || ps.map(p => p.id)).filter(id => ps.some(p => p.id === id));
 if (orgG()) { const g = {}; if (!r.g) Object.assign(g, versGrille(r)); for (const k in r.g || {}) if (/^[ld][0-6]$/.test(k) && byId(r.g[k])) g[k] = r.g[k];
  const d = [...new Set(GK.map(k => g[k]).filter(Boolean))];
  return { wk, m: 'grille', g, d, c: 'both', l: 'non', k: (r.k || []).filter(id => d.includes(id)), j: 'fixe', who: who.length ? who : ps.map(p => p.id) }; }
 return { wk, d: (r.d || []).filter(byId), c: r.c === 'both' ? 'both' : 'midi', l: ['oui', 'non'].includes(r.l) ? r.l : 'auto', k: (r.k || []).filter(byId), j: r.j === 'fixe' || (window.AB && !AB.can()) ? 'fixe' : 'choix', who: who.length ? who : ps.map(p => p.id) };
}
/* Seuls les champs (et, dans le planning, les cases) qui changent sont écrits : deux personnes du foyer
   qui modifient la même semaine en même temps ne s'effacent pas l'une l'autre. */
const save = (wk, v) => {
 const r = S().mxmp?.[wk] || {}, o = {}, diff = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
 new Set([...Object.keys(r), ...Object.keys(v)]).forEach(f => {
  if (!diff(r[f], v[f])) return;
  if (f === 'g' && r.g && v.g) new Set([...Object.keys(r.g), ...Object.keys(v.g)]).forEach(c => { if (diff(r.g[c], v.g[c])) o[`mxmp.${wk}.g.${c}`] = v.g[c]; });
  else o[`mxmp.${wk}.${f}`] = v[f];
 });
 return Object.keys(o).length ? MM()?.setMany?.(o) : undefined;
};
/* Une personne ajoutée au foyer (profil ou enfant) entre dans les semaines déjà réglées, à partir de celle-ci */
const ajouteAuxSemaines = id => Object.fromEntries(Object.entries(S().mxmp || {}).filter(([w, r]) => w >= lundi() && r?.who && !r.who.includes(id)).map(([w, r]) => [`mxmp.${w}.who`, [...r.who, id]]));

/* Répartition : chaque plat occupe des repas consécutifs (on cuisine le dimanche, on mange chaque plat 2 ou 3 fois) */
function slots(pl) {
 // chaque plat a au moins un repas : au-delà de 5 (ou 10) plats, les repas en plus vont au week-end ou au congélateur
 if (pl.m === 'grille') return GK.map(k => pl.g[k] || null);
 const k = pl.d.length, n = Math.max(pl.c === 'both' ? 10 : 5, k); if (!k) return [];
 const out = []; pl.d.forEach((id, i) => { const c = Math.floor(n / k) + (i < n % k ? 1 : 0); for (let j = 0; j < c; j++) out.push(id); });
 return out;
}
/* Soirs légers : portion du soir réduite. Auto = le soir ne dépasse pas ~450 kcal la portion. */
const soirF = (pl, d) => pl.c !== 'both' || pl.l === 'non' ? 1 : pl.l === 'oui' ? 0.75 : Math.min(1, 450 / d.kcal);
/* Portion auto : un plat (midi ou soir) couvre environ 32 % des kcal du jour de la personne, entre ×0,6 et ×2,2 */
const MEAL = 0.32;
const partOf = (p, d) => p.auto && d?.tags?.includes('plaisir') ? Math.min(1.3, Math.max(0.75, Math.round(p.kcal / 2200 * 20) / 20)) : p.auto && d?.kcal ? Math.min(2.2, Math.max(0.6, Math.round(p.kcal * MEAL / d.kcal * 20) / 20)) : p.part;
/* Portions en mesures de cuisine : poids cuit d'une portion (féculents secs ×2,5), une assiette bien remplie ≈ 450 g */
const SEC = /^(Riz|Pâtes|Quinoa|Semoule|Lentilles)/;
const poidsCuit = d => Object.entries(d?.ing || {}).reduce((a, [n, g]) => a + g * (SEC.test(n) ? 2.5 : 1), 0);
const FR = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
function assiette(g, long) {
 const q = Math.max(0.25, Math.round(g / 450 * 4) / 4), e = Math.floor(q), f = Math.round((q - e) * 100) / 100;
 if (!long) return `${e ? e : ''}${f ? FR[f] : ''} assiette${q > 1 ? 's' : ''}`;
 const N = ['', 'une', 'deux', 'trois', 'quatre'], fr = { 0.25: 'et quart', 0.5: 'et demie', 0.75: 'trois quarts' };
 if (!e) return f === 0.5 ? 'une demi-assiette' : f === 0.25 ? 'un quart d’assiette' : 'trois quarts d’assiette';
 return `${N[e] || e} assiette${e > 1 ? 's' : ''}${f ? (f === 0.75 ? ' trois quarts' : ' ' + fr[f]) : ''}`;
}
const portions = (id, pl = plan()) => { const d = byId(id); if (!d || d.dz) return []; return profils().filter(p => pl.who.includes(p.id)).map(p => { const x = partOf(p, d), g = Math.round(poidsCuit(d) * x / 10) * 10; return { name: p.name, kid: !!p.kid, g, court: assiette(g), long: assiette(g, true), k: Math.round(d.kcal * x), p: Math.round(d.p * x) }; }); };
/* Poids par personne et par repas, ingrédient par ingrédient (cuit quand la cuisson change le poids), et quantités crues à cuire pour la semaine */
const gTxt = g => g >= 1000 ? `${(Math.round(g / 50) / 20).toLocaleString('fr-FR')}\u00a0kg` : `${Math.max(5, Math.round(g / 5) * 5)}\u00a0g`;
const uTxt = (n, g) => { const u = ING[n]?.[3]; if (!u) return ''; const k = Math.max(0.5, Math.round(g / u * 2) / 2); return String(k).replace('.', ','); };
const ACUIRE = f => f >= 2 || f <= 0.8;
function parPersonne(id, pl = plan()) {
 const d = byId(id); if (!d || d.dz) return null;
 const ps = profils().filter(p => pl.who.includes(p.id)), n = Math.max(1, slots(pl).filter(x => x === id).length || 2), F = factor(pl, d);
 const ings = Object.entries(d.ing).map(([nom, g]) => ({ nom, g, f: cuisF(nom) }));
 const pers = ps.map(p => { const x = partOf(p, d); return { name: p.name, part: x, items: ings.map(i => { const u = uTxt(i.nom, i.g * x); const c = ACUIRE(i.f) && !u; return { nom: i.nom, cuit: c, txt: u || gTxt(i.g * x * (c ? i.f : 1)) }; }) }; });
 const cuire = ings.filter(i => ACUIRE(i.f) && !ING[i.nom]?.[3]).map(i => ({ nom: i.nom, cru: gTxt(i.g * F * n), cuit: gTxt(i.g * F * n * i.f) }));
 return { n, pers, cuire, ings };
}
const factor = (pl, d) => profils().filter(p => pl.who.includes(p.id)).reduce((a, p) => a + partOf(p, d), 0) || 1;

/* Ce qu’on sort pour cuisiner un plat : le même total que l’étape « Pèse avant de cuire » (tout le foyer), sinon une portion */
function aSortir(id) {
 const d = byId(id); if (!d) return null;
 const pp = parPersonne(id), k = pp ? factor(plan(), d) * pp.n : 1;
 return { n: pp ? pp.n : 0, l: Object.entries(d.ing).filter(([n]) => ING[n]).map(([nom, g]) => ({ nom, txt: !ING[nom][3] && ACUIRE(cuisF(nom)) ? gTxt(g * k) : qty(nom, g * k).split(' · ')[0] })) };
}

/* Liste de courses calculée */
/* Besoin brut par ingrédient (grammes), plats déjà cuisinés exclus */
function besoin(pl, seul) {
 const tot = {}, cuit = pl.k || [];
 slots(pl).forEach((id, i) => { if (!id || (seul ? id !== seul : cuit.includes(id))) return; const d = byId(id), f = factor(pl, d), k = pl.c === 'both' && i % 2 ? soirF(pl, d) : 1; for (const n in d.ing) tot[n] = (tot[n] || 0) + d.ing[n] * f * k; });
 const bo = S().mxbo?.[pl.wk] || {};
 slots(pl).forEach((id, i) => { if (!id || (seul ? id !== seul : cuit.includes(id))) return; pl.who.forEach(pid => boostsOf(pid, id, pl.wk).forEach(k => { const b = BOOST.find(x => x[0] === k); tot[b[2]] = (tot[b[2]] || 0) + b[3]; })); });
 if (!seul) for (const [n, g] of Object.entries(besoinPetits(pl))) tot[n] = (tot[n] || 0) + g;
 return tot;
}
/* Petits-déjeuners et collations choisis : 7 jours, un petit-déj et une collation par jour et par personne, à tour de rôle, au goût de chacun */
const PDJ_PART = 0.22;
function besoinPetits(pl) {
 const tot = {}, L = petitsSem(pl.wk).map(petitById); if (!L.length) return tot;
 profils().filter(p => pl.who.includes(p.id)).forEach(p => ['pdj', 'col'].forEach(t => { const M = L.filter(x => x.t === t && !bloque(p, x)); if (!M.length) return;
  for (let j = 0; j < 7; j++) { const x = M[j % M.length], f = t === 'pdj' && p.auto ? Math.max(0.7, Math.min(1.5, p.kcal * PDJ_PART / x.kcal)) : t === 'pdj' || p.kid ? p.part : 1; for (const n in x.ing) tot[n] = (tot[n] || 0) + x.ing[n] * f; } }));
 return tot;
}
/* À acheter = besoin − ce qui est déjà au placard */
function needs(pl, tot = besoin(pl)) {
 const st = stock();
 return Object.entries(tot).map(([n, g]) => { const x = st[cle(st, n)]; return [n, x?.u ? 0 : g - (x?.g || 0)]; }).filter(([n, g]) => g > 0.5 && ING[n]) /* ingrédient inconnu d’une recette partagée : ignoré */
  .map(([n, g]) => ({ k: slug(n), n: halalSemaine() && (ING[n][2] === 'Boucherie' || /dinde|poulet/.test(nrm(n))) ? `${n} halal` : n, g, q: qty(n, g), r: ING[n][2] }));
}
/* Besoin de toute une période de courses (plusieurs semaines), et ce qui sert après la 1re semaine (viande et poisson à congeler) */
function besoinPer(pr) {
 const tot = {}, apres = {};
 pr.weeks.forEach((w, i) => { for (const [n, g] of Object.entries(besoin(plan(w)))) { tot[n] = (tot[n] || 0) + g; if (i) apres[n] = (apres[n] || 0) + g; } });
 return { tot, apres };
}
/* Placard : mxst.<clé> = { n, g, z: 'frigo' | 'congel' | 'placard' } */
const stock = () => S().mxst || {};
/* Noms courants : « riz » au placard compte pour « Riz basmati », « carotte » pour « Carottes ». */
const ALIAS = { 'Riz basmati': ['riz', 'riz blanc'], 'Blanc de poulet': ['poulet', 'filet de poulet', 'escalope de poulet'], 'Escalope de dinde': ['dinde'], 'Bœuf haché 5 %': ['bœuf haché', 'steak haché', 'viande hachée'],
 'Pavé de saumon': ['saumon', 'filet de saumon'], 'Dos de cabillaud': ['cabillaud'], 'Thon au naturel': ['thon'], 'Yaourt grec 0 %': ['yaourt grec'], 'Crème légère 15 %': ['crème', 'crème fraîche', 'crème liquide'], 'Fromage râpé': ['gruyère', 'gruyère râpé', 'emmental râpé'],
 'Lait demi-écrémé': ['lait'], 'Lait de coco léger': ['lait de coco'], 'Huile d’olive': ['huile'], 'Pommes de terre': ['patate'], 'Jambon blanc': ['jambon'], 'Mozzarella light': ['mozzarella'], 'Fromage blanc 0 %': ['fromage blanc'],
 'Pois chiches (conserve)': ['pois chiches'], 'Haricots rouges (conserve)': ['haricots rouges'], 'Maïs (conserve)': ['maïs'], 'Champignons de Paris': ['champignons'], 'Crevettes décortiquées': ['crevettes'], 'Tortillas de blé': ['tortillas', 'wraps'],
 'Flocons d’avoine': ['avoine', 'flocons avoine'], 'Fruits rouges (surgelés)': ['fruits rouges'], 'Edamame (surgelés)': ['edamame'], 'Petits pois (surgelés)': ['petits pois'], 'Tofu ferme': ['tofu'], 'Chocolat noir 70 %': ['chocolat noir'] };
/* Comparaison souple : accents, pluriels, « de / au », « bio », quantités collées au nom */
const VIDES = new Set(['de', 'd', 'du', 'des', 'la', 'le', 'les', 'l', 'au', 'aux', 'a', 'en', 'bio', 'frais', 'surgele', 'surgeles']);
const souple = t => slug(t).split('-').filter(w => !VIDES.has(w) && !/^x?\d+(g|kg|ml|cl|l|x\d*)?$/.test(w)).map(w => w.length > 3 ? w.replace(/[sx]$/, '') : w).join(' ');
/* Une lettre en trop, en moins ou changée (« somon », « tomate concasé ») : seulement sur les mots assez longs */
const PAS_PAREIL = new Set(['poivre', 'poire']);
function presque(a, b) {
 if (a.length < 5 || b.length < 5 || a[0] !== b[0] || Math.abs(a.length - b.length) > 1 || PAS_PAREIL.has(a) || PAS_PAREIL.has(b)) return false;
 let i = 0; while (i < a.length && a[i] === b[i]) i++;
 return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1);
}
const nomsDe = nom => [nom, ...(ALIAS[nom] || [])].map(souple);
const memeNom = (ing, ecrit) => { const e = souple(ecrit); return !!e && nomsDe(ing.replace(/ halal$/, '')).some(n => n === e || presque(n, e)); };
/* Clé du placard qui correspond à un ingrédient : le nom exact d'abord, sinon un nom courant, un pluriel ou une petite faute.
   Un produit qui porte le nom exact d'un autre ingrédient (« Jambon cru », « Riz complet ») ne compte que pour lui. */
function cle(st, nom) {
 const k = slug(nom); if (st[k]) return k;
 return Object.keys(st).find(x => st[x] && (!AUTRES().has(x) || AUTRES().get(x) === nom) && memeNom(nom, x.replace(/-/g, ' '))) || k;
}
let _autres = null, _nAutres = 0;
const AUTRES = () => { const n = Object.keys(ING).length; if (n !== _nAutres) { _nAutres = n; _autres = new Map(Object.keys(ING).map(i => [slug(i), i])); } return _autres; };
const ZONES = [['frigo', 'Frigo'], ['congel', 'Congélo'], ['placard', 'Placard'], ['boissons', 'Boissons'], ['hygiene', 'Hygiène et maison']];
const zoneDef = r => ['Boucherie', 'Poissonnerie', 'Frais'].includes(r) ? 'frigo' : r === 'Boissons' ? 'boissons' : r === 'Hygiène et entretien' ? 'hygiene' : 'placard';
/* Poids moyen d'une pièce, pour écrire « ≈ 4 oignons » à côté des grammes */
const PIECE = { 'Endives': [150, 'endive'], 'Poire': [160, 'poire'], 'Kiwi': [80, 'kiwi'], 'Orange': [180, 'orange'], 'Oignons': [110, 'oignon'], 'Poivrons': [160, 'poivron'], 'Carottes': [100, 'carotte'], 'Courgettes': [250, 'courgette'], 'Aubergines': [300, 'aubergine'],
 'Tomates': [120, 'tomate'], 'Concombre': [300, 'concombre'], 'Brocoli': [400, 'brocoli'], 'Pommes de terre': [150, 'pomme de terre', 'pommes de terre'], 'Patates douces': [250, 'patate douce', 'patates douces'],
 'Blanc de poulet': [130, 'filet'], 'Escalope de dinde': [120, 'escalope'], 'Pavé de saumon': [125, 'pavé'], 'Dos de cabillaud': [125, 'dos', 'dos'], 'Haut de cuisse de poulet': [110, 'haut de cuisse', 'hauts de cuisse'] };
const piece = (n, g) => { const p = PIECE[n]; if (!p) return ''; const k = Math.max(1, Math.round(g / p[0])); const w = k > 1 ? (p[2] || p[1] + 's') : p[1]; return ` · ≈ ${k}${w.length <= 10 ? ' ' + w : ''}`; };
/* Fiche d'un dessert (une seule portion) : les quantités exactes de la recette, sans arrondi de courses */
function qtyD(n, g) {
 const u = ING[n][3]; if (u) return g === u / 2 ? '½' : g % u ? `${g} g` : `${g / u}`;
 if (n === 'Huile d’olive' || n === 'Sauce soja') return qty(n, g);
 return /^(Lait|Boisson végétale)/.test(n) ? `${g} ml` : `${g} g`;
}
function qty(n, g) {
 const u = ING[n]?.[3]; /* un ingrédient sans valeurs connues (vieille recette) ne bloque plus la fiche */ if (u) return `${Math.ceil(g / u)}`;
 if (n === 'Huile d’olive' || n === 'Sauce soja') return `${Math.ceil(g / 10)} c. à s.`;
 if (/^(Lait demi|Boisson végétale)/.test(n)) return g >= 1000 ? `${(Math.ceil(g / 100) / 10).toLocaleString('fr-FR')} L` : `${Math.ceil(g / 50) * 50} ml`;
 return (g >= 1000 ? `${(Math.ceil(g / 100) / 10).toLocaleString('fr-FR')} kg` : `${Math.ceil(g / 10) * 10} g`) + piece(n, g);
}
function liste(w) {
 const pr = periode(w || weekKey()), pl = plan(pr.key), chk = S().mxlc?.[pr.key] || {};
 const nope = S().mxlx?.[pr.key] || {}; // articles des plats retirés de la liste cette semaine (glisser ou croix)
 const bp = pr.weeks.length > 1 ? besoinPer(pr) : null, FZ = /Boucherie|Poissonnerie/;
 const auto = needs(pl, bp?.tot).filter(x => !nope[x.k]).map(x => { const n = x.n.replace(/ halal$/, ''), ap = bp && FZ.test(x.r) ? Math.min(x.g, bp.apres[n] || 0) : 0; return { ...x, ok: !!chk[x.k], ...(ap > 0.5 ? { fz: ap >= x.g - 0.5 ? 'Pour les semaines suivantes : à congeler en rentrant' : `Dont ${qty(n, ap)} pour les semaines suivantes : à congeler` } : {}) }; });
 const man = Object.entries(S().mxl || {}).filter(([, x]) => x?.n).map(([id, x]) => ({ k: 'm-' + id, id, n: x.n, q: x.q || '', r: rayonDe(x.n), ok: !!chk['m-' + id] }));
 return { pl, pr, chk, items: [...auto, ...man] };
}
const texte = items => ['Ajouts', ...SECTIONS.filter(r => r !== 'Ajouts')].map(r => { const L = items.filter(x => section(x) === r && !x.ok); return L.length ? `${r.toUpperCase()}\n${L.map(x => `☐ ${x.n}${x.q ? ` : ${x.q}` : ''}${detOf(x.n).m ? ` (${detOf(x.n).m})` : ''}${detOf(x.n).u ? ' ❗urgent' : ''}`).join('\n')}` : ''; }).filter(Boolean).join('\n\n');

/* Prix moyens en supermarché (France, fin 2026), en € par kg (ou par litre) : [bas (premier prix, promo), haut (bio, grandes marques) : la fourchette prend 70 % de l’écart], et taille du plus petit paquet courant en g */
const PRIX = {
 'Blanc de poulet': [9, 16, 400], 'Escalope de dinde': [10, 17, 400], 'Bœuf haché 5 %': [12, 19, 350], 'Pavé de saumon': [17, 30, 250], 'Dos de cabillaud': [16, 28, 250], 'Thon au naturel': [9, 16, 140],
 'Œufs': [4, 8, 360], 'Yaourt grec 0 %': [2.5, 5, 500], 'Crème légère 15 %': [3, 5.5, 200], 'Fromage râpé': [8, 14, 150], 'Feta': [10, 17, 200],
 'Riz basmati': [2, 4.5, 500], 'Pâtes': [1, 3, 500], 'Quinoa': [5, 10, 400], 'Lentilles corail': [3, 6, 500], 'Pois chiches (conserve)': [1.8, 3.5, 265], 'Haricots rouges (conserve)': [1.8, 3.5, 250], 'Tomates concassées': [1.5, 3.5, 400],
 'Lait de coco léger': [3.5, 7, 400], 'Sauce soja': [5, 10, 150], 'Huile d’olive': [8, 14, 500], 'Tortillas de blé': [4.5, 8, 320],
 'Pommes de terre': [1, 2.5, 2500], 'Patates douces': [2.5, 4.5, 1000], 'Brocoli': [2.5, 5, 400], 'Courgettes': [2, 4, 500], 'Poivrons': [3, 5.5, 500], 'Oignons': [1.3, 3, 1000], 'Carottes': [1.2, 2.5, 1000],
 'Haricots verts': [3, 7, 500], 'Épinards': [3, 7, 400], 'Filet mignon de porc': [11, 18, 500], 'Crevettes décortiquées': [18, 32, 200], 'Jambon blanc': [11, 20, 160], 'Mozzarella light': [8, 13, 125], 'Fromage blanc 0 %': [2, 3.5, 500],
 'Semoule': [1.5, 3.5, 500], 'Pesto': [11, 20, 190], 'Moutarde': [4, 8, 200], 'Maïs (conserve)': [3, 5.5, 140], 'Pain de mie complet': [3, 6, 500], 'Bacon 3 %': [14, 24, 120], 'Allumettes de jambon': [11, 18, 150], 'Blanc de dinde (tranches)': [12, 22, 160],
 'Crème légère 7 %': [3, 5.5, 200], 'Pain de campagne': [4, 8, 400], 'Bœuf émincé': [16, 26, 300], 'Haché de poulet': [10, 16, 350], 'Haché de porc': [8, 13, 350], 'Haché végétal (soja)': [12, 20, 250], 'Tofu ferme': [8, 14, 200],
 'Lentilles vertes': [3, 6, 500], 'Champignons de Paris': [4, 7, 250], 'Aubergines': [2.5, 5, 500], 'Feuilles de lasagne': [3, 6, 500], 'Ricotta': [8, 13, 250], 'Haut de cuisse de poulet': [6, 11, 500], 'Tomates': [2.5, 5, 500], 'Concombre': [2, 4, 300],
 'Edamame (surgelés)': [7, 12, 400], 'Lait demi-écrémé': [0.9, 1.5, 1000], 'Cottage cheese': [6, 10, 200], 'Flocons d’avoine': [2, 4.5, 500], 'Banane': [1.6, 2.8, 1000], 'Gnocchis': [3.5, 7, 500], 'Miel': [10, 20, 250], 'Cornichons': [5, 9, 200],
 'Skyr': [3, 6, 450], 'Granola': [7, 13, 375], 'Fruits rouges (surgelés)': [6, 11, 500], 'Pomme': [2, 3.5, 1000], 'Amandes': [12, 22, 200], 'Beurre de cacahuète': [7, 13, 350], 'Compote sans sucres ajoutés': [2.5, 5, 400], 'Avocat': [5, 9, 300],
 'Fromage frais léger': [8, 13, 150], 'Pain complet': [4, 8, 400], 'Galettes de riz': [8, 14, 130], 'Houmous': [10, 16, 200], 'Whey (protéine de lait)': [25, 45, 500], 'Emmental': [8, 14, 200], 'Boisson végétale avoine': [1.3, 2.5, 1000], 'Saumon fumé': [30, 50, 120],
 'Chocolat noir 70 %': [9, 18, 100], 'Noix': [14, 25, 200], 'Dattes': [6, 12, 250], 'Barre protéinée': [20, 35, 60], 'Clémentines': [2.5, 4.5, 1000], 'Fromage à raclette': [11, 20, 400], 'Fromage à fondue (comté, beaufort)': [18, 30, 400], 'Reblochon': [14, 22, 450],
 'Jambon cru': [22, 40, 100], 'Rosette': [15, 25, 150], 'Lardons': [9, 15, 200], 'Chorizo': [12, 22, 100], 'Bœuf haché 15 %': [10, 16, 350], 'Cheddar': [10, 16, 150], 'Mozzarella': [7, 13, 125], 'Parmesan': [18, 30, 100],
 'Crème fraîche épaisse': [4, 7, 200], 'Beurre': [8, 14, 250], 'Rouleau de pâte à pizza': [4.5, 8, 260], 'Frites surgelées au four': [2.5, 4.5, 1000], 'Saucisses de Toulouse': [8, 13, 500], 'Merguez': [9, 15, 400], 'Saucisses de Strasbourg': [6, 11, 350], 'Pain à hot-dog': [4, 8, 360], 'Rouleau de pâte brisée': [3, 7, 230], 'Chèvre (bûche)': [10, 18, 180], 'Pain à burger': [4.5, 8, 300], 'Pain pita': [4.5, 8, 280], 'Baguette': [3.5, 6, 250], 'Pain de mie': [2.5, 5, 500], 'Farine': [0.9, 2, 1000],
 'Sauce burger': [7, 12, 250], 'Mayonnaise': [5, 10, 235], 'Chips tortilla (nachos)': [7, 12, 200], 'Laitue': [3, 6, 300], 'Vin blanc': [5, 10, 750], 'Fraises': [6, 12, 250], 'Crème de pistache': [18, 35, 190], 'Kadaïf (cheveux d’ange)': [10, 20, 250], 'Sauce barbecue': [4, 8, 260],
 'Tofu fumé': [10, 16, 200], 'Tempeh': [15, 24, 200], 'Protéines de soja texturées': [10, 18, 250], 'Haricots blancs (conserve)': [2, 4, 265], 'Pois cassés': [3, 5, 500], 'Riz complet': [2.5, 5, 500], 'Spaghetti complets': [2, 4, 500], 'Boulgour': [3, 6, 500],
 'Chou-fleur': [2.5, 5, 800], 'Poireaux': [2.5, 4.5, 500], 'Petits pois (surgelés)': [2.5, 5, 1000], 'Lait de soja sans sucre': [1.6, 3, 1000], 'Yaourt au soja nature': [4, 7, 500], 'Graines de chia': [10, 20, 200],
 'Ravioles': [9, 15, 240], 'Pilons de poulet': [5, 9, 600], 'Cordon bleu': [10, 16, 200], 'Côtes de porc': [8, 13, 400], 'Pain naan': [6, 10, 260], 'Fromage ail et fines herbes': [14, 22, 150],
 'Roquette': [10, 18, 125], 'Croûtons': [8, 14, 90], 'Röstis (surgelés)': [4, 7, 600], 'Base de pinsa': [9, 15, 230], 'Chapelure': [3, 6, 250]
};
/* Par rayon, quand l'ingrédient n'est pas dans la table (ingrédients de « Créer mon plat ») */
const PRAY = { 'Fruits et légumes': [2, 5, 500], 'Boucherie': [10, 20, 400], 'Poissonnerie': [15, 30, 250], 'Frais': [5, 12, 200], 'Épicerie': [3, 9, 300], 'Boissons': [1, 4, 1000] };
/* Articles ajoutés à la main (pas de quantité) : prix d'un article courant, par mot-clé, sinon 1,50 à 4 € */
const PMOT = [[/\b(cafe|capsules?|dosettes?)\b/, 3, 7], [/\b(lessive|adoucissant)/, 5, 12], [/\b(papier toilette|essuie|sopalin)/, 3, 7], [/\b(couches?)\b/, 9, 16], [/\b(shampo|gel douche|dentifrice|deodorant)/, 2, 5],
 [/\b(eau|eaux)\b/, 1.5, 4], [/\b(bieres?)\b/, 4, 9], [/\b(vins?|champagne|whisky|rhum|vodka)\b/, 5, 15], [/\b(jus|soda|cola|coca)/, 1.5, 3.5], [/\b(chips|biscuits?|gateaux?|cereales?)\b/, 1.5, 3.5],
 [/\b(viande|steaks?|poulet|boeuf|porc|saumon|poisson)\b/, 5, 12], [/\b(fromages?|yaourts?)\b/, 2, 5], [/\b(pain|baguette)\b/, 1, 2.5], [/\b(lait)\b/, 1, 2], [/\b(beurre)\b/, 2, 3.5]];
const prixAuto = x => { const n = x.n.replace(/ halal$/, ''), p = PRIX[n] || PRAY[x.r] || PRAY['Épicerie'], kg = Math.max(x.g, p[2]) / 1000; return [kg * p[0], kg * (p[0] + (p[1] - p[0]) * 0.7)]; };
const prixMain = x => { const m = PMOT.find(([re]) => re.test(nrm(x.n))); return m ? [m[1], m[2]] : [1.5, 4]; };
/* Fourchette pour une liste : [bas, haut, articles estimés au mot] */
function budget(items) {
 let lo = 0, hi = 0, man = 0; const ray = {};
 items.forEach(x => { const [a, b] = x.id ? (man++, prixMain(x)) : prixAuto(x); lo += a; hi += b; const s = section(x), r = ray[s] = ray[s] || [0, 0]; r[0] += a; r[1] += b; });
 return { lo, hi, man, ray };
}
/* ---------- Mes dépenses de courses : mxdep.<période> = { d: date, a: montant du ticket, lo, hi: estimation } ---------- */
const eur = v => `${(Math.round(v * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 })} €`;
const montant = v => { const n = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return isFinite(n) && n > 0 && n < 5000 ? Math.round(n * 100) / 100 : 0; };
function depCarte(pr) {
 const D = S().mxdep || {}, cur = D[pr.key], all = Object.entries(D).filter(([, x]) => x?.a > 0).sort((a, b) => a[1].d < b[1].d ? 1 : -1);
 const mois = ymd(new Date()).slice(0, 7), tot = all.filter(([, x]) => x.d.startsWith(mois)).reduce((t, [, x]) => t + x.a, 0);
 const moy = all.length ? all.slice(0, 6).reduce((t, [, x]) => t + x.a, 0) / Math.min(all.length, 6) : 0;
 const nomM = new Date().toLocaleDateString('fr-FR', { month: 'long' });
 return `<details class="card tf-det tf-dep" ${all.length ? 'open' : ''}><summary><span class="grow"><b>Mon budget courses${tot ? ` : ${eur(tot)} en ${nomM}` : ''}</b><small>${all.length ? `${all.length} course${all.length > 1 ? "s" : ""} notée${all.length > 1 ? "s" : ""} · en moyenne ${eur(moy)}` : 'Note le montant de ton ticket'}</small></span></summary>`
  + `<div class="row tf-depf"><label class="sr" for="rpdep">Montant du ticket de ces courses, en euros</label><input id="rpdep" inputmode="decimal" placeholder="Montant du ticket (€)" value="${cur?.a ? String(cur.a).replace('.', ',') : ''}" autocomplete="off" enterkeyhint="done"><button class="p" data-rp="depsave">${cur?.a ? 'Modifier' : 'Noter'}</button></div>`
  + (all.length ? `<ul class="tf-budl">${all.slice(0, 5).map(([k, x]) => `<li><span>${new Date(x.d + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}${x.lo ? `<small class="mut"> · estimé ${fourchette(x.lo, x.hi)}</small>` : ''}</span><span>${eur(x.a)}</span></li>`).join('')}</ul>` : `<p class="mut" style="margin:8px 0 0;font-size:var(--t-s)">Après tes courses, note le total du ticket (ou photographie-le avec « Commande drive reçue ? »). Tu verras ici ce que tu dépenses par mois, comparé à l’estimation.</p>`)
  + `</details>`;
}
function depSave(v, auto) {
 const a = montant(v), m = MM(); if (!a) { m?.toast?.('Écris le montant du ticket, par exemple 84,50'); return; }
 const { items, pr } = liste(), b = items.length ? budget(items) : null, old = S().mxdep?.[pr.key];
 m?.setMany?.({ [`mxdep.${pr.key}`]: { d: old?.d || ymd(new Date()), a, ...(b ? { lo: Math.floor(b.lo), hi: Math.ceil(b.hi) } : {}) } });
 if (!auto) m?.toast?.(`${eur(a)} noté dans ton budget courses`, { label: 'Annuler', fn: () => { m?.setMany?.({ [`mxdep.${pr.key}`]: old }); m?.rerender?.(); } }); m?.rerender?.();
}
const pas = v => v < 20 ? 1 : v < 100 ? 5 : 10;
const fourchette = (lo, hi) => { const a = Math.floor(lo / pas(lo)) * pas(lo), b = Math.max(a + 1, Math.ceil(hi / pas(hi)) * pas(hi)); return `${a} – ${b} €`; };

/* ---------- Icônes (traits, pas d'emoji) ---------- */
const svg = (d, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
 flag: '<path d="M5 3v18M5 4h13l-3 4 3 4H5"/>', filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
 cam: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.5-2h5.6l1.5 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.5"/>',
 plus: '<path d="M12 5v14M5 12h14"/>', cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
 book: '<path d="M5 5.5A1.5 1.5 0 0 1 6.5 4H19v14H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/><path d="M9 8h6M9 11h4"/>', back: '<path d="M15 5l-7 7 7 7"/>',
 dice: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r="1.1" fill="currentColor"/><circle cx="15" cy="15" r="1.1" fill="currentColor"/><circle cx="15" cy="9" r="1.1" fill="currentColor"/><circle cx="9" cy="15" r="1.1" fill="currentColor"/>',
 clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/>', share: '<path d="M12 4v11M8 8l4-4 4 4"/><path d="M5 13v6h14v-6"/>',
 chev: '<path d="m9 6 6 6-6 6"/>', msg: '<path d="M5 5.5h14A1.5 1.5 0 0 1 20.5 7v8a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5v-3.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z"/>', mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>', copy: '<rect x="8" y="8" width="11.5" height="11.5" rx="2"/><path d="M15.5 8V5.5A1.5 1.5 0 0 0 14 4H6A1.5 1.5 0 0 0 4.5 5.5V14A1.5 1.5 0 0 0 6 15.5h2"/>', swap: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>', bowl: '<path d="M4 11h16a8 8 0 0 1-16 0z"/><path d="M10 4.5c0 1-1 1.5-1 2.5M14 4.5c0 1-1 1.5-1 2.5"/>',
 scan: '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><path d="M8 9h8M8 12h8M8 15h5"/>', box: '<path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z"/><path d="M4 8.5 12 13l8-4.5M12 13v7"/>', cart: '<path d="M2.5 4h2.6l2.4 11.2h10.3L20.5 7.5H6"/><circle cx="9.5" cy="19.6" r="1.5"/><circle cx="16.8" cy="19.6" r="1.5"/>', leaf: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19 13 11"/>'
};
const DRIVES = [['Leclerc', 'https://www.e.leclerc/'], ['Carrefour', 'https://www.carrefour.fr/'], ['Auchan', 'https://www.auchan.fr/'], ['Intermarché', 'https://www.intermarche.com/']];
/* Sites ajoutés par le foyer (Réglages) : mxdrv.<id> = { n, u, t } */
const drives = () => [...DRIVES, ...Object.entries(S().mxdrv || {}).filter(([, x]) => x?.n && /^https?:\/\/[^\s]+$/i.test(x?.u || ''))  /* liens web sécurisés seulement */.sort((a, b) => (a[1].t || 0) - (b[1].t || 0)).map(([id, x]) => [x.n, x.u, id])];

/* ---------- Écran Repas ---------- */
/* Où en est la semaine : Choisir → Acheter → Cuisiner → Manger */
// étape en cours : calculée toute seule, ou choisie en touchant une étape (mxet.<lundi>)
function etapeCur(pl) {
 if (!pl.d.length) return 0;
 if (pl.d.every(id => pl.k.includes(id))) return 3;
 const f = S().mxet?.[pl.wk]; if (f >= 1 && f <= 3) return f;
 return liste().items.filter(x => !x.ok).length ? 1 : 2;
}
function etapes(pl) {
 const cur = etapeCur(pl), L = ['Choisir', 'Acheter', 'Cuisiner', 'Manger'], T = ['choisir tes plats', 'les courses', 'cuisiner', 'bon appétit'];
 return `<details class="tf-stepd"><summary><span><b>Étape ${cur + 1} sur 4</b> · ${T[cur]}</span><i class="tf-prog" aria-hidden="true"><i style="width:${(cur + 1) * 25}%"></i></i></summary><ol class="ux-steps" aria-label="Étapes de la semaine">${L.map((l, i) => `<li class="${i < cur ? 'ok' : i === cur ? 'cur' : ''}"><button data-rp="etape" data-v="${i}"${i === cur ? ' aria-current="step"' : ''} aria-label="Étape ${i + 1} : ${l}${i === cur ? ' (en cours)' : ''}">${l}</button></li>`).join('')}</ol></details>`;
}
/* Un seul endroit pour ajouter son propre plat : à la main, ou depuis un lien ou une vidéo (TikTok, Instagram, site) */
const addRow = (cls = '') => `<button class="opt ux-opt tf-addpl ${cls}" data-rp="addplat"><span class="oi">${svg('<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>')}</span><span class="grow"><b>Ajouter un plat</b><small>À la main, ou depuis TikTok, Instagram, un site</small></span>${svg(IC.chev, 18)}</button>`;
const addCard = () => `<div class="card tf-addc">${addRow()}</div>`;
let ADD = null; // d'où vient le choix : 'view' (écran Repas) ou 'pick' (liste des plats)
function sheetAdd() {
 const s = $('#rpm .sheet'); if (!s) return;
 s.innerHTML = `<div class="mx-top"><div class="row"><h3 class="grow" id="rpmt" style="margin:0">Ajouter un plat</h3><button class="tf-x" data-rp="addx" aria-label="${ADD === 'pick' ? 'Retour' : 'Fermer'}">${svg(IC.x)}</button></div></div>
  <p class="mut" style="margin:4px 0 10px;font-size:var(--t-s)">Il rejoint « Mes plats » et tu peux le choisir chaque semaine.</p>
  <div class="ux-list tf-addch"><button class="opt ux-opt" data-rp="new"><span class="oi">${svg(IC.plus)}</span><span class="grow"><b>Créer à la main</b><small>Son nom, puis les ingrédients et leurs quantités</small></span>${svg(IC.chev, 18)}</button>
  <button class="opt ux-opt" data-rp="imp"><span class="oi">${svg(IC.share)}</span><span class="grow"><b>Depuis un lien ou une vidéo</b><small>Colle le lien TikTok, Instagram ou d’une recette</small></span>${svg(IC.chev, 18)}</button>
  ${MM()?.fn ? `<button class="opt ux-opt" data-rp="comm"><span class="oi">${svg(IC.leaf)}</span><span class="grow"><b>Recettes des autres</b><small>Celles que d’autres ont partagées, les plus ajoutées d’abord</small></span>${svg(IC.chev, 18)}</button>` : ''}</div>`;
}
const goutsMots = p => `${[['non', 'N’aime pas', 'Ex. champignons, courgettes'], ['aime', 'Adore', 'Ex. poulet, patate douce']].map(([k, l, ph]) => `<p class="tf-lab">${l}</p>
  <div class="tf-tags">${p[k].map((m, i) => `<span class="tf-tag ${k}">${esc(m)}<button class="tf-x" data-rp="rmgout" data-id="${esc(p.id)}" data-k="${k}" data-i="${i}" aria-label="Retirer ${esc(m)}">${svg(IC.x, 14)}</button></span>`).join('')}</div>
  <div class="row"><input id="rpg-${k}-${esc(p.id)}" list="rping" placeholder="${ph}" autocomplete="off" enterkeyhint="done" aria-label="${l} (${esc(p.name)})"><button class="p" data-rp="addgout" data-id="${esc(p.id)}" data-k="${k}" aria-label="Ajouter">${svg(IC.plus)}</button></div>`).join('')}`;
const ingListe = () => `<datalist id="rping">${Object.keys(ING).map(n => `<option value="${esc(n)}">`).join('')}</datalist>`;
function goutsHTML() {
 const ps = profils(); if (!ps.length) return '';
 return `<details class="card tf-det" ${fo('gout')}><summary><h3>Goûts de chacun</h3><span class="mut" style="font-size:var(--t-s)">ce qu’on aime ou pas</span></summary>${ps.map(p => `<div class="tf-gout"><h3>${esc(p.name)}${p.kid ? ` <small class="mut">${p.age} an${p.age > 1 ? 's' : ''}</small>` : ''}</h3>
  <div class="chips" style="flex-wrap:wrap;margin:0" role="group" aria-label="Régime de ${esc(p.name)}">${GOUTS.map(([t, l]) => `<button data-rp="nogo" data-id="${esc(p.id)}" data-v="${t}" class="${p.nogo.includes(t) ? 'on' : ''}" aria-pressed="${p.nogo.includes(t)}">${l}</button>`).join('')}</div>
  ${goutsMots(p)}
 </div>`).join('')}${ingListe()}
  <p class="mut" style="font-size:var(--t-s);margin:8px 0 0">Les plats qui ne plaisent pas passent en bas de la liste, ceux qu’on adore en haut.</p></details>`;
}
/* Trois idées de plats selon l'objectif, les goûts et le temps disponible */
function idees(p, goal, temps) {
 const q = { nogo: p.nogo || [], non: p.non || [] }, tag = goal === 'cut' || goal === 'slow' ? 'leger' : goal === 'bulk' || goal === 'gain' ? 'prot' : 'rapide';
 const ok = PLATS.filter(d => courant(d) && !bloque(q, d) && (!temps || (d.min && d.min <= temps))), fan = d => +(p.aime || []).some(m => touche(d, m)), L = [...ok.filter(d => d.tags.includes(tag)), ...ok.filter(d => !d.tags.includes(tag))].sort((a, b) => fan(b) - fan(a));
 const out = [], vu = new Set(); for (const d of L) { const k = Object.keys(d.ing)[0]; if (vu.has(k)) continue; vu.add(k); out.push(d); if (out.length === 3) break; }
 return out;
}
function view() {
 const pl = plan(), ps = profils(), sl = slots(pl);
 const d0 = new Date(pl.wk + 'T12:00'), fin = new Date(d0); fin.setDate(fin.getDate() + 4);
 const per = `${d0.getDate()} au ${fin.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;
 if (RT.tab === 'rec') return rtHead(pl) + rtView();
 let h = `${rtHead(pl)}<h2 class="sr" hidden>${wkOff(pl.wk) > 0 ? `${wkNom(pl.wk)} : du` : 'Semaine du'} ${per}<small class="mut" style="font-weight:400;margin-left:6px">· cuisine le ${window.RG?.get?.().prep === 'sam' ? 'samedi' : 'dimanche'}</small></h2>${(pr => pr.t ? `<p class="mut tf-wfor">Dans tes courses du ${jourLong(pr.t)}, prévues pour ${pr.weeks.length} semaine${pr.weeks.length > 1 ? 's' : ''}</p>` : '')(periode(pl.wk))}${etapes(pl)}`;
 if (pl.m === 'grille') h += grilleCard(pl);
 else if (!pl.d.length) {
  h += `<div class="card tf-empty"><h3>Prépare ta semaine en 4 étapes</h3><ol><li>Choisis tes plats.</li><li>Fais les courses avec la liste toute prête.</li><li>Cuisine le ${window.RG?.get?.().prep === 'sam' ? 'samedi' : 'dimanche'}.</li><li>Mange : tes portions sont prêtes.</li></ol>
  <button class="p big" data-rp="pick">${svg(IC.plus)} Choisir mes plats</button><button class="tf-implnk" data-rg="org" data-v="grille">Ou fais ton planning midi et soir, jour par jour</button></div>${addCard()}`;
 } else {
  /* Une seule action principale selon l'étape : Acheter → Ma liste, Cuisiner → plan de cuisson */
  const reste = liste().items.filter(x => !x.ok).length, cur = etapeCur(pl);
  const btnListe = p => `<button class="${p ? 'p big' : 'grow'}" data-rp="go-courses">${svg(IC.cart)} ${p ? `Ma liste · ${reste} à acheter` : 'Ma liste'}</button>`;
  const btnCuire = p => `<button class="${p ? 'p big' : 'big'} tf-cookb" data-rp="cookplan">${svg(IC.clock, 18)} Plan de cuisson pas à pas</button>`;
  const grid = `<div class="tf-grid">${pl.d.map(id => { const d = byId(id), n = sl.filter(x => x === id).length, ck = pl.k.includes(id), pr = portions(id, pl);
   return `<div class="tf-gc${ck ? ' fait' : ''}"><button class="tf-gx" data-rp="unsel" data-id="${id}" aria-label="Retirer ${esc(d.nom)} de la semaine">${svg(IC.x, 14)}</button><button class="tf-gb" data-rp="rec" data-id="${id}" aria-label="Voir la recette : ${esc(d.nom)}">${thBig(d)}<span class="tf-gt"><b>${esc(d.nom)}</b><small>${n} repas${d.min ? ` · ${d.min} min` : ''}</small>${pr.length ? '' : `<small>${d.kcal} kcal la portion</small>`}${sgBadge(d)}${ck ? '' : placardBadge(d)}</span></button>${`<button class="tf-gck${ck ? ' on' : ''}" data-rp="cuit" data-id="${id}" aria-pressed="${ck}" aria-label="${ck ? 'Cuisiné' : 'J’ai cuisiné'} : ${esc(d.nom)}">${svg(IC.check, 16)}<span>${ck ? 'Cuisiné' : 'Cuisiné ?'}</span></button>`}</div>`; }).join('')}</div>`;
  const [main, links] = cur === 1 ? [btnListe(true), `<button class="tf-next" data-rp="etape" data-v="2">${svg(IC.check, 16)} Courses faites</button><button data-rp="pick">Changer mes plats</button>`]
   : cur === 2 ? [btnCuire(true), `<button data-rp="pick">Changer mes plats</button><button data-rp="go-courses">Ma liste</button>`]
   : !pl.d.every(id => pl.k.includes(id)) ? [`<button class="p big" data-rp="cookplan">${svg(IC.clock, 18)} Plan de cuisson</button>`, `<button data-rp="etape" data-v="2">Revenir à Cuisiner</button><button data-rp="pick">Changer mes plats</button>`]
   : [`<p class="tf-done">Tout est cuisiné : bon appétit !</p>`, `<button data-rp="pick">Changer mes plats</button>`];
  const tete = `<div class="tf-wkh"><h3>Mes plats <span>${pl.d.length}</span></h3><button class="tf-chg" data-rp="pick">${svg(IC.swap, 18)} Changer mes plats</button></div>`;
  const plusT = `<button class="tf-gadd" data-rp="pick">${svg(IC.plus, 30)}<b>Ajouter un plat</b><small>Dans nos ${allPlats().length} recettes ou le tien</small></button>`;
  const links2 = links.replace(/<button data-rp="pick">Changer mes plats<\/button>/, '');
  h += `<div class="card tf-wkc"><div class="tf-big1w">${main}</div>${tete}${grid.replace(/<\/div>$/, plusT + '</div>')}${links2 ? `<div class="tf-lnks tf-lrow">${links2}</div>` : ''}</div>`;
  h += '<!--MORE-->';
  if (MM()?.fn) h += `<button class="card tf-commb" data-rp="comm">${svg(IC.leaf, 22)}<span class="grow"><b>${GENS.les}</b><small>Les recettes des autres, classées par nombre d’ajouts</small></span>${svg(IC.chev, 18)}</button><button class="card tf-commb" data-rp="dec">${svg(IC.search, 22)}<span class="grow"><b>Découvrir</b><small>Recettes et séances des autres : cherche, filtre, abonne-toi</small></span>${svg(IC.chev, 18)}</button>`;
  h += `<button class="tf-implnk tf-shwk" data-rp="shwk">${svg(IC.share, 18)} Partager ma semaine</button>`;
  if (pl.j === 'fixe') h += `<details class="card tf-det tf-week" ${fo('rep')}><summary><h3>Jour par jour</h3></summary>${JOURS.map((j, i) => {
   const mi = pl.c === 'both' ? sl[i * 2] : sl[i], so = pl.c === 'both' ? sl[i * 2 + 1] : null;
   return `<div class="tf-day"><b>${j}</b><span class="tf-slot"><small>Midi</small>${mi ? esc(byId(mi).nom) : '<em class="mut">Libre</em>'}</span><span class="tf-slot"><small>Soir${so && soirF(pl, byId(so)) < 1 ? ` · léger, ${Math.round(byId(so).kcal * soirF(pl, byId(so)))} kcal` : ''}</small>${so ? esc(byId(so).nom) : '<em class="mut">Libre</em>'}</span></div>`;
  }).join('')}</details>`;
  const base = pl.c === 'both' ? 10 : 5, plus = [...new Set(sl.slice(base))];
  if (plus.length) h += `<div class="card"><p class="tf-lab" style="margin-top:0">En plus cette semaine</p><p style="margin:0">${plus.map(id => esc(byId(id).nom)).join(', ')}</p><p class="mut" style="margin:6px 0 0;font-size:var(--t-s)">Une portion de chaque, pour le week-end ou à mettre au congélateur.</p></div>`;
 }
 h += petitsCard(pl);
 h += `<details class="card tf-det" ${fo('reg')}><summary><h3>Réglages de la semaine</h3><span class="mut" style="font-size:var(--t-s)">${pl.m === 'grille' ? 'planning midi et soir' : `${pl.c === 'both' ? 'midis et soirs' : 'midis'} · ${pl.j === 'choix' ? 'au choix' : 'jours fixes'}`} · ${pl.who.length} pers.</span></summary>
  <p class="tf-lab">Comment vous organisez la semaine ?</p>
  <div class="seg" role="group" aria-label="Organisation de la semaine"><button data-rg="org" data-v="prep" class="${pl.m !== 'grille' ? 'on' : ''}" aria-pressed="${pl.m !== 'grille'}">Meal prep</button><button data-rg="org" data-v="grille" class="${pl.m === 'grille' ? 'on' : ''}" aria-pressed="${pl.m === 'grille'}">Planning midi et soir</button></div>
  <p class="mut" style="font-size:var(--t-s);margin:6px 0 0">${pl.m === 'grille' ? 'Tu places un plat à chaque repas, du lundi au dimanche. Il arrive tout seul dans le journal.' : 'Tu choisis tes plats, l’app les répartit sur la semaine et tu cuisines tout d’un coup.'}</p>
  ${pl.m === 'grille' ? '' : `<p class="tf-lab">Repas préparés à l’avance</p>
  <div class="seg" role="group" aria-label="Repas préparés"><button data-rp="c" data-v="midi" class="${pl.c === 'midi' ? 'on' : ''}" aria-pressed="${pl.c === 'midi'}">Midis (5)</button><button data-rp="c" data-v="both" class="${pl.c === 'both' ? 'on' : ''}" aria-pressed="${pl.c === 'both'}">Midis et soirs (10)</button></div>
  ${pl.c === 'both' ? `<p class="tf-lab">Soirs légers</p><div class="seg" role="group" aria-label="Soirs légers">${[['auto', 'Auto (kcal)'], ['oui', 'Toujours'], ['non', 'Non']].map(([v, l]) => `<button data-rp="l" data-v="${v}" class="${pl.l === v ? 'on' : ''}" aria-pressed="${pl.l === v}">${l}</button>`).join('')}</div>` : ''}
  <p class="tf-lab">Quel plat chaque jour ?</p><div class="seg" role="group" aria-label="Quel plat chaque jour"><button data-rp="jfix" data-v="choix" class="${pl.j === 'choix' ? 'on' : ''}" aria-pressed="${pl.j === 'choix'}">Au choix, le jour même</button><button data-rp="jfix" data-v="fixe" class="${pl.j === 'fixe' ? 'on' : ''}" aria-pressed="${pl.j === 'fixe'}">Jours fixes</button></div>
  <p class="mut" style="font-size:var(--t-s);margin:6px 0 0">${pl.j === 'choix' ? 'Dans le journal, tu touches le plat que tu as envie de manger : la portion restante se met à jour.' : 'Chaque plat a ses jours, il arrive tout seul dans le journal.'}</p>`}
  ${ps.length ? `<p class="tf-lab">Pour qui ?</p><div class="chips" style="flex-wrap:wrap">${ps.map(p => `<button data-rp="who" data-id="${esc(p.id)}" class="${pl.who.includes(p.id) ? 'on' : ''}" aria-pressed="${pl.who.includes(p.id)}">${esc(p.name)}${p.kid ? ` · ${p.age} an${p.age > 1 ? 's' : ''}` : p.auto ? ` · ${p.kcal.toLocaleString('fr-FR')} kcal` : p.part !== 1 ? ` · portion ×${String(p.part).replace('.', ',')}` : ''}</button>`).join('')}</div>
  <div class="tf-lnks tf-lrow">${ps.filter(p => p.kid).map(p => `<button data-rp="kidedit" data-id="${esc(p.id)}">Modifier ${esc(p.name)}</button>`).join('')}<button data-rp="kidnew">${svg(IC.plus, 16)} Ajouter un enfant</button>${MM()?.tf ? '<button data-lm="tfinvite">Inviter un adulte</button>' : ''}</div>
  ${pl.d.length ? `<ul class="tf-parts">${pl.d.map(id => { const d = byId(id); return `<li><span>${esc(d.nom)}</span><small>${ps.filter(p => pl.who.includes(p.id)).map(p => { const x = partOf(p, d); const g = Math.round(poidsCuit(d) * x / 10) * 10; return p.kid ? `${esc(p.name)} ≈ ${g} g, ${assiette(g, true)}` : `${esc(p.name)} ${String(x).replace('.', ',')} part${x > 1 ? 's' : ''} · ${Math.round(d.kcal * x)} kcal · ≈ ${g} g, ${assiette(g, true)}`; }).join(' · ')}</small></li>`; }).join('')}</ul>` : ''}
  <p class="mut" style="font-size:var(--t-s);margin:6px 0 0">${ps.some(p => p.auto && pl.who.includes(p.id)) ? 'Portions calculées selon les kcal du jour de chacun : un plat couvre environ un tiers de la journée.' : 'Portions standard.'} Le réglage se fait dans les objectifs de chacun.</p>` : ''}
 </details>`;
 if (ps.length) h += `<button class="tf-implnk" data-lm="tab" data-t="profil">Goûts de chacun : dans ton profil</button>`;
 { const i = h.indexOf('<!--MORE-->'); if (i >= 0) h = h.slice(0, i) + `<details class="tf-more"><summary><span>Petits-déj et réglages</span>${svg(IC.chev, 16)}</summary>` + h.slice(i + 11) + '</details>'; }
 return h;
}

/* Petits-déj et collations de la semaine : on coche, les ingrédients vont dans la liste.
   Affichage en carrousels qui défilent de côté (sucré, salé), « Les miennes » en haut avec l'ajout à la main */
let PXT = 'pdj', PXS = 'tout', PXF = null;
const pxMot = t => t === 'pdj' ? ['petit-déj', 'Mes petits-déj'] : ['collation', 'Mes collations'];
function pxForm(t) {
 const f = PXF, ok = f.nom.trim() && +String(f.kcal).replace(',', '.') > 0;
 return `<div class="tf-pxf" role="group" aria-label="Ajouter ${t === 'pdj' ? 'mon petit-déj' : 'ma collation'}">
  <label class="tf-lab" for="pxf-nom">Nom</label><input id="pxf-nom" data-pxi="nom" value="${esc(f.nom)}" maxlength="60" placeholder="${t === 'pdj' ? 'Ex. Bol de céréales et lait' : 'Ex. Compote et 2 biscuits'}" autocomplete="off" enterkeyhint="next">
  <div class="tf-pxf2"><div><label class="tf-lab" for="pxf-k">Calories (kcal)</label><input id="pxf-k" data-pxi="kcal" value="${esc(f.kcal)}" inputmode="decimal" placeholder="200" enterkeyhint="next"></div>
  <div><label class="tf-lab" for="pxf-p">Protéines (g)</label><input id="pxf-p" data-pxi="p" value="${esc(f.p)}" inputmode="decimal" placeholder="10" enterkeyhint="done"></div></div>
  <div class="seg" role="group" aria-label="Sucré ou salé" style="margin-top:10px">${[['sucre', 'Sucré'], ['sale', 'Salé']].map(([v, l]) => `<button data-rp="pxst" data-v="${v}" class="${f.st === v ? 'on' : ''}" aria-pressed="${f.st === v}">${l}</button>`).join('')}</div>
  <p class="tf-manque">Écris un nom et les calories pour enregistrer.</p><div class="tf-pxfb"><button data-rp="pxcancel">Annuler</button><button class="p" data-rp="pxsave" ${ok ? '' : 'disabled'}>Enregistrer</button></div></div>`;
}
function petitsCard(pl) {
 const ch = petitsSem(pl.wk), n = ch.length, t = PXT, [mot, mes] = pxMot(t);
 const carte = (x, no) => { const on = ch.includes(x.id);
  return `<div class="tf-pxc${on ? ' on' : ''}${x.perso ? ' perso' : ''}"><button data-rp="ptog" data-id="${esc(x.id)}" class="${on ? 'on' : ''}" aria-pressed="${on}"><span class="tf-ck">${on ? svg(IC.check, 16) : ''}</span><b>${esc(x.nom)}</b><span class="tf-pxm"><b>${x.kcal}</b> kcal · <b>${x.p}</b> g prot.</span><small class="mut">${x.st === 'sale' ? 'Salé' : 'Sucré'}${x.perso ? ' · à moi' : ''}</small>${no.length ? `<small class="tf-no">Pas pour ${esc(no.join(', '))}</small>` : ''}</button>${x.dz ? `<button class="tf-pxrec" data-rp="rec" data-id="${x.id}">Voir la recette<span class="sr"> : ${esc(x.nom)}</span></button>` : ''}${x.perso ? `<button class="tf-pxx" data-rp="pxdel" data-id="${esc(x.id)}" aria-label="Supprimer ${esc(x.nom)}">${svg(IC.x, 14)}</button>` : ''}</div>`; };
 const rang = (titre, L, extra = '') => `<h4 class="tf-pxh">${titre}${L.length ? ` <span class="mut">${L.length}</span>` : ''}</h4><div class="tf-pxr" data-noelastic role="list" aria-label="${esc(titre)}">${extra}${L.map(({ x, no }) => `<div role="listitem">${carte(x, no)}</div>`).join('')}</div>`;
 const voir = x => PXS === 'tout' || x.st === PXS;
 const prep = L => L.map(x => ({ x, no: refus(x, pl.who) })).filter(({ no }) => no.length < pl.who.length || !pl.who.length).sort((a, b) => (a.no.length > 0) - (b.no.length > 0) || ch.includes(b.x.id) - ch.includes(a.x.id));
 const mine = prep(mesPetits().filter(x => x.t === t && voir(x))), ide = prep(PETITS.filter(x => x.t === t && voir(x)));
 const add = `<div role="listitem"><button class="tf-pxadd" data-rp="pxadd" aria-expanded="${!!PXF}">${svg(IC.plus, 20)}<span>Ajouter ${t === 'pdj' ? 'mon petit-déj' : 'ma collation'}</span></button></div>`;
 return `<details class="card tf-det" ${fo('px')}><summary><h3>Petits-déj et collations</h3><span class="mut" style="font-size:var(--t-s)">${n ? `${n} choisi${n > 1 ? 's' : ''}` : 'à choisir'}</span></summary>
  <p class="mut" style="margin:6px 0 0;font-size:var(--t-s)">Touche ceux que tu veux cette semaine : de quoi en faire 7 jours pour chacun arrive dans ta liste de courses, et ils te sont proposés quand tu ajoutes un petit-déjeuner ou une collation. Fais glisser de côté pour en voir plus.</p>
  <div class="seg" role="tablist" aria-label="Petits-déj ou collations" style="margin-top:10px">${[['pdj', 'Petit-déjeuner'], ['col', 'Collations']].map(([v, l]) => { const k = ch.filter(id => petitById(id)?.t === v).length; return `<button role="tab" data-rp="pxt" data-v="${v}" class="${t === v ? 'on' : ''}" aria-selected="${t === v}">${l}${k ? ` · ${k}` : ''}</button>`; }).join('')}</div>
  <div class="chips tf-pxs" role="group" aria-label="Sucré ou salé">${[['tout', 'Tout'], ['sucre', 'Sucré'], ['sale', 'Salé']].map(([v, l]) => `<button data-rp="pxs" data-v="${v}" class="${PXS === v ? 'on' : ''}" aria-pressed="${PXS === v}">${l}</button>`).join('')}</div>
  ${rang(mes, mine, add)}${PXF ? pxForm(t) : ''}
  ${PXS !== 'sale' ? [['reseaux', 'Vus sur les réseaux'], ['leger', 'Desserts protéinés légers'], ['gourmand', 'Desserts protéinés gourmands']].map(([k, l]) => { const L = ide.filter(({ x }) => x.dz === k); return L.length ? rang(l, L) : ''; }).join('') : ''}
  ${(autres => PXS === 'tout' ? rang('Idées sucrées', autres.filter(({ x }) => x.st === 'sucre')) + rang('Idées salées', autres.filter(({ x }) => x.st === 'sale')) : rang(PXS === 'sale' ? 'Idées salées' : 'Idées sucrées', autres))(ide.filter(({ x }) => !x.dz))}
  <p class="mut" style="font-size:var(--t-s);margin:8px 0 0">Les ${mot}s que tu ajoutes te sont proposés en premier, mais ne vont pas dans la liste de courses (on ne connaît pas leurs ingrédients).</p></details>`;
}
document.addEventListener('input', e => {
 const i = e.target.closest('[data-pxi]'); if (!i || !PXF) return; PXF[i.dataset.pxi] = i.value.slice(0, 60);
 const ok = PXF.nom.trim() && +String(PXF.kcal).replace(',', '.') > 0, sv = $('[data-rp=pxsave]'); if (sv) sv.disabled = !ok;
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest?.('[data-pxi]')) { e.preventDefault(); const n = { nom: '#pxf-k', kcal: '#pxf-p' }[e.target.dataset.pxi]; if (n) $(n)?.focus(); else $('[data-rp=pxsave]')?.click(); } });

/* Image d'un ingrédient ou d'un article : nos propres dessins (ingart.js), choisis d'après le nom */
const IMAGES = [['cacahuete', /cacahuete|arachide/], ['coco', /coco/], ['jus', /jus |compote/], ['papier', /papier|essuie|sopalin|mouchoir|couche/], ['flacon', /shampo|gel douche|savon|creme solaire|deodorant/], ['dentifrice', /dentifrice|brosse a dent/], ['menage', /lessive|vaisselle|eponge|javel|nettoyant|poubelle/], ['chips', /chips|\baperos?\b|aperitif|cracker/],
 ['conserve', /tomates? (concassee|pelee)|concentre|conserve/], ['tomate', /tomate/], ['patatedouce', /patates? douces?/], ['patate', /pommes? de terre|patate|frites?\b/], ['epice', /epice|piment|curry|paprika|cumin|harissa/], ['oignon', /oignon|echalote/], ['ail', /\bail\b/], ['carotte', /carotte/], ['brocoli', /brocoli/], ['chou', /\bchoux?\b|choucroute/], ['courgette', /courgette|concombre|cornichon/], ['poivron', /poivron/], ['aubergine', /aubergine/], ['champignon', /champignon/], ['salade', /salade|laitue|epinard|roquette|mache/], ['haricotsverts', /haricots? verts?|petits pois|edamame/], ['mais', /mais\b/], ['legumineuse', /lentille|pois chiche|haricot|pois casse/], ['avocat', /avocat/],
 ['banane', /banane/], ['pomme', /pomme/], ['orange', /clementine|orange|mandarine/], ['citron', /citron/], ['fraise', /fraise|framboise/], ['baies', /myrtille|fruits? rouges/], ['raisin', /raisin|datte/], ['poire', /\bpoires?\b/], ['kiwi', /kiwi/], ['noix', /amande|noix|noisette|pistache|cajou|granola/],
 ['poulet', /poulet|dinde|volaille|cuisse/], ['saucisse', /saucisse|saucisson|merguez/], ['jambon', /bacon|lardon|jambon|chorizo|rosette|allumette/], ['viande', /boeuf|porc|veau|agneau|steak|viande|hache|filet mignon/], ['crevette', /crevette|gambas|crustace/], ['poisson', /saumon|cabillaud|thon|poisson|colin|sardine|truite/],
 ['oeuf', /oeuf/], ['beurre', /beurre/], ['fromage', /fromage(?! blanc)|gruyere|raclette|feta|mozza|emmental|parmesan|cheddar|comte|ricotta|reblochon|chevre|cottage/], ['yaourt', /yaourt|skyr|creme|fromage blanc/], ['lait', /\blait|boisson vegetale|whey/], ['baguette', /baguette/], ['pain', /pain|biscotte|brioche/], ['galette', /tortilla|wrap|galette|pate a pizza|pate brisee/], ['pates', /\bpates\b(?! (a (tartiner|pizza|tarte)|de (fruits?|campagne|foie)|brisee|feuilletee|sablee)\b)|spaghetti|lasagne|gnocchi|nouille/], ['riz', /riz|semoule|quinoa|boulgour/], ['avoine', /avoine|cereale|muesli/], ['farine', /farine/],
 ['huile', /huile|olive/], ['miel', /miel|confiture|sirop/], ['sel', /\bsel\b|poivre/], ['bocal', /sauce|pesto|moutarde|mayo|ketchup|houmous|bouillon/], ['chocolat', /chocolat|barre/], ['bonbon', /bonbon|haribo|sucette/], ['biscuit', /biscuit|gateau/], ['sucre', /sucre/], ['cafe', /cafe/], ['the', /\bthe\b|tisane/], ['vin', /vin\b/], ['biere', /biere/], ['eau', /\beau\b/], ['soda', /soda|coca|limonade/], ['glace', /glace/], ['pizza', /pizza/], ['tofu', /tofu|tempeh|soja/]];
function img(nom) { const t = slug(nom).replace(/-/g, ' '); /* « pâté » et « pâtes » ne diffèrent que par l'accent */
 const k = /pâtés?(?![a-zà-ÿ])/i.test(nom.normalize('NFC')) ? 'bocal' : IMAGES.find(([, re]) => re.test(t))?.[0];
 return window.IA?.svg(k) || ''; }
/* Précisions d'un article, gardées d'une liste à l'autre : mxld.<nom> = { m: marque, u: urgent } */
const detOf = n => S().mxld?.[slug(n)] || {};
const enListe = () => { try { return localStorage.getItem('tf_liste') === 'l'; } catch { return false; } };
/* « Tu as peut-être besoin » : ce que tu rachètes souvent d'abord, puis les basiques ; rien de ce qui est déjà sur la liste ou à la maison */
const PANIER_TYPE = ['Lait', 'Œufs', 'Pain', 'Beurre', 'Bananes', 'Café', 'Papier toilette', 'Huile d’olive', 'Yaourts', 'Tomates', 'Eau', 'Liquide vaisselle'];
function peutEtre(items) {
 const n = {}; Object.values(S().mxhc || {}).forEach(c => Object.values(c?.i || {}).forEach(x => { if (x?.n) n[x.n] = (n[x.n] || 0) + 1; }));
 const pris = new Set([...items.map(x => slug(x.n)), ...Object.values(stock()).filter(x => x?.g > 0).map(x => slug(x.n || ''))]);
 const L = [...Object.keys(n).sort((a, b) => n[b] - n[a]), ...PANIER_TYPE].filter(x => { const k = slug(x); if (pris.has(k)) return false; pris.add(k); return true; }).slice(0, 8);
 return L.length ? `<div class="tf-besoin"><h3>Tu as peut-être besoin</h3><div>${L.map(x => `<button data-rp="addp" data-v="${esc(x)}" aria-label="Ajouter ${esc(x)}"><i class="tf-ia">${img(x)}</i><span>${esc(x)}</span></button>`).join('')}</div></div>` : '';
}
/* Fiche « précisions » d'un article : quantité, marque, urgent */
let DET = null;
const fermerDet = () => { document.getElementById('rpdet')?.remove(); DET = null; };
function ouvrirDet(k) {
 const x = liste().items.find(y => y.k === k); if (!x) return; fermerDet(); const d = detOf(x.n); const frais = AU_FRAIS.includes(x.r); DET = { k, id: x.id, n: x.n, u: !!d.u, z: frais ? (section(x) === 'Congélo' ? 'congel' : 'frigo') : '' };
 document.body.insertAdjacentHTML('beforeend', `<div id="rpdet"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rpdett">
  <div class="row"><i class="tf-ia">${img(x.n)}</i><h3 class="grow" id="rpdett">${esc(x.n)}</h3><button class="tf-x" data-rp="detx" aria-label="Fermer">${svg(IC.x, 18)}</button></div>
  ${x.id ? `<label class="tf-lab" for="rpdn">Nom de l’article</label><input id="rpdn" value="${esc(x.n)}" maxlength="60" autocomplete="off" enterkeyhint="done"><label class="tf-lab" for="rpdq">Quantité</label><input id="rpdq" value="${esc(x.q)}" placeholder="Ex. 2, 500 g, 1 pack" maxlength="20" autocomplete="off">` : `<p class="mut">Quantité calculée d’après tes plats : ${esc(x.q)}</p>`}
  <label class="tf-lab" for="rpdm">Marque ou précision</label><input id="rpdm" value="${esc(d.m || '')}" placeholder="Ex. bio, sans lactose, une marque" maxlength="40" autocomplete="off">
  ${DET.z ? `<div class="seg tf-dz" role="group" aria-label="À ranger au">${[['frigo', 'Frigo'], ['congel', 'Congélo']].map(([z, l]) => `<button type="button" data-rp="dz" data-v="${z}" class="${DET.z === z ? 'on' : ''}" aria-pressed="${DET.z === z}">${l}</button>`).join('')}</div>` : ''}
  <button class="big tf-urg${DET.u ? ' on' : ''}" data-rp="urg" aria-pressed="${DET.u}">Urgent</button>
  <button class="p big" data-rp="detok">Enregistrer</button></div></div>`);
}
function garderDet() {
 if (!DET) return; const m = (document.getElementById('rpdm')?.value || '').trim(), q = document.getElementById('rpdq')?.value.trim(), nom = DET.id && (document.getElementById('rpdn')?.value || '').trim().slice(0, 60) || DET.n, o = {};
 // article renommé : les précisions suivent le nouveau nom
 if (slug(nom) !== slug(DET.n)) o[`mxld.${slug(DET.n)}`] = undefined;
 const z = AU_FRAIS.includes(rayonDe(nom)) ? (DET.zt ? DET.z : detOf(DET.n).z) : '';
 o[`mxld.${slug(nom)}`] = m || DET.u || z ? { ...(m ? { m } : {}), ...(DET.u ? { u: 1 } : {}), ...(z ? { z } : {}) } : undefined;
 if (nom !== DET.n) o[`mxl.${DET.id}.n`] = nom.charAt(0).toUpperCase() + nom.slice(1);
 if (DET.id && q != null) o[`mxl.${DET.id}.q`] = q;
 fermerDet(); MM()?.setMany?.(o); MM()?.rerender?.();
}

/* Placard : renommer un produit (toucher son nom ou appui long) */
let STN = null;
function ouvrirSt(k) {
 const x = stock()[k]; if (!x?.n) return; fermerDet(); STN = k;
 document.body.insertAdjacentHTML('beforeend', `<div id="rpdet"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rpdett">
  <div class="row"><i class="tf-ia">${img(x.n)}</i><h3 class="grow" id="rpdett">${esc(x.n)}</h3><button class="tf-x" data-rp="detx" aria-label="Fermer">${svg(IC.x, 18)}</button></div>
  <label class="tf-lab" for="rpsn">Nom du produit</label><input id="rpsn" value="${esc(x.n)}" maxlength="60" autocomplete="off" enterkeyhint="done">
  <button class="p big" data-rp="stok">Enregistrer</button></div></div>`);
}
function garderSt() {
 const k = STN, x = stock()[k], v = (document.getElementById('rpsn')?.value || '').trim().slice(0, 60); fermerDet(); STN = null;
 if (!x || !v || v === x.n) return;
 const n = v.charAt(0).toUpperCase() + v.slice(1), k2 = slug(n) || k, autre = k2 !== k ? stock()[k2] : null;
 if (autre && ((autre.z || 'placard') !== (x.z || 'placard') || !!autre.u !== !!x.u)) return MM()?.toast?.(`« ${autre.n} » est déjà à la maison : choisis un autre nom`);
 const o = { [`mxst.${k2}`]: { ...x, n, g: Math.round((x.g || 0) + (autre?.g || 0)) } }, avant = { [`mxst.${k2}`]: autre || (k2 === k ? x : undefined) };
 if (k2 !== k) { o[`mxst.${k}`] = undefined; avant[`mxst.${k}`] = x; }
 MM()?.setMany?.(o); MM()?.rerender?.(); MM()?.toast?.(`Renommé : ${n}`, { label: 'Annuler', fn: () => { MM()?.setMany?.(avant); MM()?.rerender?.(); } });
}

/* ---------- Écran Courses ---------- */
let CV = 'liste', ZF = 'tout';
const SHUT = new Set(['_bud']), ZOPEN = new Set(); let ZEDIT = null;
document.addEventListener('toggle', e => { const d = e.target, r = d?.dataset?.ray, z = d?.dataset?.zo; if (r) d.open ? SHUT.delete(r) : SHUT.add(r); if (z) d.open ? ZOPEN.add(z) : ZOPEN.delete(z); }, true);
/* Une fois par appareil : remet à sa place ce que l'ancien tri avait mal rangé (ex. « Frites allumettes » dans Hygiène) */
function fixZones() {
 try { if (localStorage.getItem('tf_zfix1')) return; localStorage.setItem('tf_zfix1', '1'); } catch { return; }
 const o = {}; Object.entries(stock()).forEach(([k, x]) => { if (!x?.n || !['hygiene', 'boissons'].includes(x.z)) return; const z = stockGuess(x.n); if (z !== x.z && !famille(x.n)) o[`mxst.${k}`] = { ...x, z }; });
 if (Object.keys(o).length) MM()?.setMany?.(o);
}
let CRSM = (() => { try { return localStorage.getItem('tf_crsm') === '1'; } catch { return false; } })();
document.addEventListener('toggle', e => { if (e.target.classList?.contains('tf-crsm')) { CRSM = e.target.open; try { localStorage.setItem('tf_crsm', CRSM ? '1' : '0'); } catch {} } }, true);
/* Listes des semaines passées (lecture seule) : ce qui avait été acheté ou pas */
function passe() {
 const cur = lundi(), ws = Object.keys(S().mxmp || {}).filter(k => /^\d{4}-\d\d-\d\d$/.test(k) && k < cur && (S().mxmp[k]?.d || []).length).sort().reverse().slice(0, 12);
 let h = `<button class="tf-implnk" data-rp="cv" data-v="liste" style="margin-top:6px">‹ Ma liste</button><h2 class="sr">Mes listes précédentes</h2>`;
 if (!ws.length) return h + `<div class="card">${window.MASC?.cherche() || ''}<p style="margin:0">Pas encore de liste passée.</p><p class="mut" style="margin:6px 0 0;font-size:var(--t-s)">Les listes des semaines terminées apparaîtront ici.</p></div>`;
 return h + ws.map(w => { const { items } = liste(w), k = items.filter(x => x.ok).length;
  return `<details class="card tf-det"><summary><h3>Semaine du ${wkDates(w)}</h3><span class="tf-cnt">${k}/${items.length}</span></summary>${items.length ? SECTIONS.map(r => { const L = items.filter(x => section(x) === r); return L.length ? `<h4 class="tf-lab" style="margin:10px 0 4px">${r}</h4><ul class="tf-list tf-past">${L.map(x => `<li class="${x.ok ? 'ok' : ''}"><span>${x.ok ? '✓ ' : ''}${esc(x.n)}${x.q ? ` <small class="mut">${esc(x.q)}</small>` : ''}</span></li>`).join('')}</ul>` : ''; }).join('') : '<p class="mut">Liste vide.</p>'}</details>`; }).join('');
}
function courses() {
 fixZones();
 const { pl, items } = liste(), rest = items.filter(x => !x.ok).length, nst = Object.values(stock()).filter(x => x?.n && x.g > 0).length;
 let h = `<div class="seg tf-cv" role="tablist" aria-label="Courses"><button role="tab" data-rp="cv" data-v="liste" class="${CV === 'liste' ? 'on' : ''}" aria-selected="${CV === 'liste'}">${svg(IC.cart, 17)} Liste${rest ? ` · ${rest}` : ''}</button><button role="tab" data-rp="cv" data-v="placard" class="${CV === 'placard' ? 'on' : ''}" aria-selected="${CV === 'placard'}">${svg(IC.box, 17)} Placard${nst ? ` · ${nst}` : ''}</button></div>`;
 if (CV === 'placard') return h + placard();
 if (CV === 'drive') return h + (window.DR?.view?.() || '');
 if (CV === 'passe') return h + passe();
 h += '<!--OPT-->';
 const c = crs(), pr = periode(weekKey());
 let opt = (pr.t ? tripSel() : weekSel('courses')); h += `<h2 class="sr">Ma liste${items.length ? ` · ${rest} à acheter` : ''}</h2>${pr.t ? `<p class="mut tf-wfor">Courses du ${jourLong(pr.t)} : plats ${perDates(pr)}</p>` : pl.wk !== curWeek() ? `<p class="mut tf-wfor">Pour la semaine du ${wkDates(pl.wk)}</p>` : ''}`; if (profils().length) h += `<p class="mut tf-wfor">Liste pour ${pl.who.length} personne${pl.who.length > 1 ? 's' : ''} · <button class="tf-quil" data-rp="qui" aria-label="Changer pour qui est la liste">changer</button></p>`; opt += `<button class="tf-crsb" data-rp="crs">${svg(IC.cal, 18)}<span class="grow">${c.set ? `<b>Courses ${rythme(c)}</b><small>Modifier le jour ou le rythme</small>` : `<b>Quand fais-tu tes courses ?</b><small>Choisis ton jour, et toutes les 2 semaines si tu veux</small>`}</span>${svg(IC.chev, 16)}</button>`;
 h += `<div class="card tf-addli"><label class="sr" for="rpadd">Ajouter des articles</label><div class="row"><input id="rpadd" placeholder="Ajouter : café…" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><button class="tf-mic${VOX.on ? ' on' : ''}" data-rp="mic" aria-pressed="${VOX.on}" aria-label="${VOX.on ? 'Arrêter la dictée' : 'Dicter des articles'}">${svg(IC.mic)}</button>${window.TK ? `<button class="tf-mic tf-note" data-tk="note" aria-label="Ajouter depuis la photo d’une liste">${svg(IC.cam)}</button>` : ''}<button class="p" data-rp="add" aria-label="Ajouter">${svg(IC.plus)}</button></div><div class="chips tf-addp" id="rpaddp" aria-label="Propositions"></div><p class="mut tf-addtip" id="rpaddtip" aria-live="polite"></p></div>`;
 { const n = items.length, k = items.filter(x => x.ok).length; if (n) h += `<div class="tf-cprog"><i class="tf-prog" aria-hidden="true"><i style="width:${Math.round(k / n * 100)}%"></i></i><span>${k} sur ${n} dans le chariot</span>${n > k ? `<button class="tf-shq" data-rp="share" aria-label="Partager la liste par message, WhatsApp ou e-mail">${svg(IC.share, 18)} Partager</button>` : ''}</div>`; }
 { const R0 = items.filter(x => !x.ok); if (R0.length) { const b0 = budget(R0); h += `<p class="tf-cbud"><span>Budget estimé</span><b>${fourchette(b0.lo, b0.hi)}</b></p>`; } }
 { const R = items.filter(x => !x.ok); if (R.length) { const b = budget(R), cart = items.filter(x => x.ok), bc = cart.length ? budget(cart) : null;
  opt += `<details class="card tf-det tf-bud" ${SHUT.has('_bud') ? '' : 'open'} data-ray="_bud"><summary><span class="grow"><b>Budget estimé : ${fourchette(b.lo, b.hi)}</b><small>${R.length} article${R.length > 1 ? 's' : ''} à acheter · voir le détail</small></span></summary>`
   + `<ul class="tf-budl">${SECTIONS.filter(r => b.ray[r]).map(r => `<li><span>${r}</span><span>${fourchette(...b.ray[r])}</span></li>`).join('')}${bc ? `<li class="mut"><span>Déjà dans le chariot</span><span>${fourchette(bc.lo, bc.hi)}</span></li>` : ''}</ul>`
   + `<p class="mut" style="margin:8px 0 0;font-size:var(--t-s)">Prix moyens en supermarché : le bas pour les premiers prix et les promos, le haut pour les grandes marques (le bio coûte souvent plus). Ce que tu as déjà au placard n’est pas compté${b.man ? `, et ${b.man > 1 ? `les ${b.man} articles ajoutés à la main sont estimés` : 'l’article ajouté à la main est estimé'} à l’unité` : ''}.</p></details>`; } }
 opt += habCarte(pr); opt += depCarte(pr);
 opt += `<button class="tf-implnk" data-rp="cv" data-v="passe">${svg(IC.clock, 18)} Voir mes listes précédentes</button>`;
 if (triMontrer(items)) h += `<div class="card tf-tri1"><button class="tf-tri1b" data-rp="tri">${svg(IC.check)}<span class="grow"><b>Coche ce que tu as déjà</b><small>Une seule fois, ta liste sera plus courte</small></span></button><button class="tf-tri1x" data-rp="trilater" aria-label="Plus tard">${svg(IC.x, 16)}</button></div>`;
 else if (S().mxtri?.later && !S().mxtri?.ok && items.some(x => !x.id && !x.ok)) h += `<button class="tf-trir" data-rp="tri">${svg(IC.box, 18)}<span class="grow"><b>Pas encore fait : ce que tu as déjà</b><small>Coche-le pour raccourcir ta liste</small></span>›</button>`;
 if (!items.length && pl.d.length) h += `<div class="card"><p style="margin:0">Tout est déjà au placard pour cette semaine.</p><p class="mut" style="margin:6px 0 0;font-size:var(--t-s)">Ajoute ici ce qui manque en dehors des plats.</p></div>`;
 else if (!items.length) h += `<div class="card">${window.MASC?.cherche() || ''}<p style="margin:0">Ta liste est vide.</p><p class="mut" style="margin:6px 0 12px;font-size:var(--t-s)">Choisis tes plats de la semaine : les ingrédients arrivent ici avec les bonnes quantités.</p><button class="p big" data-rp="go-repas">Choisir mes plats</button></div>`;
 else { const tuiles = !enListe(), urg = x => +!!detOf(x.n).u, row = x => `<li class="${x.ok ? 'ok' : ''}${urg(x) && !x.ok ? ' urgent' : ''}"><label class="tf-coche"><input type="checkbox" data-rp="chk" data-k="${esc(x.k)}" aria-label="${esc(x.n)}" ${x.ok ? 'checked' : ''}>${tuiles ? `<i class="tf-ia">${img(x.n)}</i>` : ''}</label><button class="tf-nom" data-rp="det" data-k="${esc(x.k)}"><span>${esc(x.n)}${urg(x) && !x.ok ? '<small class="tf-urgl">Urgent</small>' : ''}${detOf(x.n).m ? `<small class="tf-mq">${esc(detOf(x.n).m)}</small>` : ''}${x.id && !x.ok && (x.rs = reste(x.n)) ? `<small class="tf-have">Il en reste ${esc(x.rs.q)} ${esc(ouLabel(x.rs.z))}</small>` : ''}${x.fz && !x.ok ? `<small class="tf-fz">${esc(x.fz)}</small>` : ''}</span></button>${x.q ? `<small class="mut">${tuiles && !x.ok ? esc(x.q).replace(' · ', '<br>') : esc(x.q)}</small>` : ''}${x.ok ? '' : `<button class="tf-det1" data-rp="det" data-k="${esc(x.k)}" aria-label="Préciser ${esc(x.n)} : quantité, marque, urgent">⋯</button>`}${x.id ? `<button class="tf-x" data-rp="del" data-id="${esc(x.id)}" aria-label="Retirer ${esc(x.n)}">${svg(IC.x, 16)}</button>` : `<button class="tf-x" data-rp="delauto" data-k="${esc(x.k)}" data-n="${esc(x.n)}" aria-label="Retirer ${esc(x.n)} de la liste cette semaine">${svg(IC.x, 16)}</button>`}</li>`, ok = items.filter(x => x.ok);
  h += `<div class="${tuiles ? 'tf-tuiles' : 'tf-cols'}">` + ['Ajouts', ...SECTIONS.filter(r => r !== 'Ajouts')].map(r => { const L = items.filter(x => section(x) === r && !x.ok).sort((p, q) => urg(q) - urg(p)); if (!L.length) return '';
   return `<details class="card tf-rayon tf-det" ${SHUT.has(r) ? '' : 'open'} data-ray="${esc(r)}"><summary><h3>${r}</h3><span class="tf-cnt">${L.length}</span></summary><ul class="tf-list">${L.map(row).join('')}</ul></details>`; }).join('') + '</div>';
  if (ok.length) h += `<details class="card tf-det tf-ok" ${SHUT.has('_ok') ? '' : ''} data-ray="_ok"><summary><h3>Dans le chariot</h3><span class="tf-cnt">${ok.length}</span></summary><ul class="tf-list">${ok.map(row).join('')}</ul></details>`; }
 h += peutEtre(items);
 opt += `<button class="tf-implnk" data-rp="vue">${enListe() ? 'Afficher en grosses tuiles' : 'Afficher en liste simple'}</button>`;
 if (rest && window.TK) opt += TK.bouton();
 if (items.some(x => x.ok)) h += `<button class="p big" data-rp="fini" style="margin-bottom:12px">${svg(IC.check)} Courses terminées : ranger au placard</button>`;
 if (rest) opt += `<div class="row tf-acts"><button class="big tf-share grow" data-rp="share">${svg(IC.share)} Partager</button><button class="big grow" data-rp="cv" data-v="drive">${svg(IC.cart)} Mon drive</button></div>`;
 else opt += `<div class="tf-lnks"><button data-rp="cv" data-v="drive">${svg(IC.cart, 16)} Mon drive</button></div>`;
 h += pubSpon('courses'); // en bas de la liste, après les articles et les boutons
 return h.replace('<!--OPT-->', `<details class="tf-crsm"${CRSM ? ' open' : ''}><summary aria-label="Semaine, jour des courses, budget, partager, mon drive"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="6" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18" cy="12" r="1.7"/></svg></summary><div class="tf-crsmp">${opt}</div></details>`);
}
function placard() {
 const st = Object.entries(stock()).filter(([, x]) => x?.n && x.g > 0), cnt = z => st.filter(([, x]) => (x.z || 'placard') === z).length, nTri = triItems().length;
 const addBox = `<div class="card"><label class="tf-lab" for="rpst">Ajouter à la maison</label><div class="row"><input id="rpst" placeholder="Ex. riz, 6 œufs, gel douche" autocomplete="off" enterkeyhint="done"><button class="tf-mic" data-rp="mic" data-t="st" aria-pressed="false" aria-label="Dicter ce que tu as à la maison">${svg(IC.mic)}</button><button class="p" data-rp="addst" aria-label="Ajouter à la maison">${svg(IC.plus)}</button></div>
  <p class="mut tf-addtip" id="rpsttip" aria-live="polite"></p><p class="mut" style="margin:6px 0 0;font-size:var(--t-s)">Touche un nom pour le renommer. Écris ou dicte plusieurs produits d’un coup, séparés par une virgule. Rangé tout seul au bon endroit : frigo, congélo, placard, boissons ou hygiène. Pour ranger un produit ailleurs, touche le bouton de sa zone puis choisis la nouvelle.</p></div>`;
 // placard vide (premier usage) : une seule carte qui explique, au lieu de cinq zones vides
 if (!st.length) return `<div class="card tf-tri1">${window.MASC?.cherche() || ''}<h3 style="margin:0">Ton placard est vide pour l’instant</h3><p style="margin:6px 0 0">Il se remplit tout seul : quand tu as fini tes courses, ce que tu as coché est rangé ici. Quand tu cuisines, les ingrédients en sortent.</p>
  <p class="mut" style="margin:6px 0 ${nTri ? '12px' : '0'};font-size:var(--t-s)">${nTri ? 'Pour démarrer, coche ce que tu as déjà parmi ta liste : ça ne sera plus à acheter.' : 'Pour démarrer, choisis tes plats de la semaine, puis coche ce que tu as déjà. Tu peux aussi ajouter un produit ci-dessous.'}</p>${nTri ? `<button class="p big" data-rp="tri">${svg(IC.check)} Je coche ce que j’ai déjà</button>` : ''}</div>` + addBox;
 let h = `<details class="tf-more"><summary>Ce que tu as à la maison</summary><p>Mis à jour avec tes courses cochées. Quand tu cuisines, les ingrédients sortent tout seuls, et ce que tu as déjà n’est plus remis sur la liste.</p></details>
 <div class="chips tf-zf" style="flex-wrap:wrap" role="group" aria-label="Filtrer le placard">${[['tout', 'Tout'], ...ZONES].map(([z, l]) => `<button data-rp="zf" data-v="${z}" class="${ZF === z ? 'on' : ''}" aria-pressed="${ZF === z}">${l}${z !== 'tout' && cnt(z) ? ` · ${cnt(z)}` : ''}</button>`).join('')}</div>`;
 // plats faisables avec ce qu'on a déjà
 const idees = ZF === 'tout' ? ideesPlacard() : []; // sur une zone (Placard, Frigo…), on ne montre que ses produits
 if (idees.length) h += `<div class="card tf-deja"><p class="tf-lab" style="margin-top:0">Avec ce que tu as déjà</p>${idees.slice(0, 3).map(({ d, m }) => `<button type="button" class="tf-idee" data-rp="rec" data-id="${esc(d.id)}" aria-label="Voir le plat : ${esc(d.nom)}">${th(d)}<span class="grow"><b>${esc(d.nom)}</b><small class="mut">${m.length ? `Il manque ${esc(m.slice(0, 3).map(r => r.nom.toLowerCase()).join(', '))}${m.length > 3 ? ` et ${m.length - 3} autre${m.length > 4 ? 's' : ''}` : ''}` : 'Tu as tout'}</small></span>${svg(IC.chev, 16)}</button>`).join('')}${idees.length > 3 ? `<button class="big" style="margin-top:8px" data-rp="idees">Voir les ${idees.length} idées</button>` : ''}</div>`;
 const Z = ZF === 'tout' ? ZONES : ZONES.filter(([z]) => z === ZF);
 h += '<div class="tf-cols">' + Z.map(([z, l]) => { const L = st.filter(([, x]) => (x.z || 'placard') === z); if (!L.length && ZF === 'tout') return '';
  return `<details class="card tf-rayon tf-det" data-zo="${z}" ${L.length && (ZF !== 'tout' || ZOPEN.has(z) || L.length <= 6) ? 'open' : ''}><summary><h3>${l}</h3><span class="tf-cnt">${L.length || ''}</span></summary>${L.length ? `<ul class="tf-list">${L.map(([k, x]) => `<li><button type="button" class="tf-link grow" data-rp="stnom" data-k="${esc(k)}" aria-label="Renommer ${esc(x.n)}">${esc(x.n)}</button><small class="mut">${esc(x.u ? `×${Math.round(x.g)}` : ING[x.n] ? qty(x.n, x.g) : `${Math.round(x.g)} g`)}</small><button class="s" data-rp="zone" data-k="${esc(k)}" aria-expanded="${ZEDIT === k}" aria-label="${esc(x.n)} est rangé : ${l}. Changer de place">${l} ▾</button><button class="tf-x" data-rp="unst" data-k="${esc(k)}" aria-label="Retirer ${esc(x.n)} du placard">${svg(IC.x, 16)}</button>${ZEDIT === k ? `<div class="chips tf-zm" role="group" aria-label="Ranger ${esc(x.n)} dans">${ZONES.map(([zz, ll]) => `<button data-rp="zset" data-k="${esc(k)}" data-v="${zz}" class="${zz === z ? 'on' : ''}" aria-pressed="${zz === z}">${ll}</button>`).join('')}</div>` : ''}</li>`).join('')}</ul>` : `<p class="mut" style="margin:0;font-size:var(--t-s)">Rien pour l’instant.</p>`}</details>`; }).join('') + '</div>';
 if (nTri) h += `<button class="big" data-rp="tri" style="margin-bottom:12px">${svg(IC.check)} Cocher ce que j’ai déjà dans ma liste</button>`;
 return h + addBox;
}

/* ---------- « J'ai déjà » : premier usage des courses ----------
   La première liste contient tout (huile, riz, épices…) car le placard est vide. Une feuille montre les articles des plats
   rangés comme à la maison ; on touche ce qu'on a déjà, ça part au placard (quantité de la semaine) et sort de la liste.
   mxtri.ok = 1 (foyer) quand c'est fait. « Plus tard » (mxtri.later) remplace la carte par une ligne de rappel en haut de la liste ;
   le bouton « Cocher ce que j'ai déjà » reste toujours dans Placard pour le refaire. */
const triItems = () => liste().items.filter(x => !x.id && !x.ok);
const triMontrer = items => !S().mxtri?.ok && !S().mxtri?.later && items.some(x => !x.id && !x.ok) && Object.values(stock()).filter(x => x?.n && x.g > 0).length < 5;
let TRI = null, TRIX = [];
const TRIZ = [['placard', 'Au placard', 'pâtes, riz, conserves, huile, épices…'], ['frigo', 'Au frigo', 'œufs, fromage, crème, légumes…'], ['congel', 'Au congélo', ''], ['boissons', 'Boissons', ''], ['hygiene', 'Hygiène et maison', '']];
const triZone = x => detOf(x.n).z || (/surgel|congel/i.test(x.n) ? 'congel' : x.id ? stockGuess(x.n) : x.r === 'Fruits et légumes' ? (/oignon|\bail\b|echalote|pommes? de terre|patates?|bananes?|citrons?/.test(nrm(x.n)) ? 'placard' : 'frigo') : zoneDef(x.r));
function openTri() {
 TRI = new Set(); TRIX = []; lastFocus = document.activeElement;
 document.body.insertAdjacentHTML('beforeend', `<div id="rpm" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet tf-tris" role="dialog" aria-modal="true" aria-labelledby="rpmt"></div></div>`);
 triSheet(); $('#rpm [data-rp=close]')?.focus();
}
function triSheet() {
 const s = $('#rpm .sheet'); if (!s || !TRI) return;
 const L = triItems(), n = TRI.size + TRIX.length;
 s.innerHTML = `<div class="row" style="justify-content:space-between;align-items:center"><h3 id="rpmt" style="margin:0">Qu’as-tu déjà à la maison ?</h3><button class="s" data-rp="close">Fermer</button></div>
 <p class="mut" style="margin:6px 0 4px;font-size:var(--t-s)">Touche ce qui te reste. Pas besoin d’être précis : ce que tu touches ne sera pas à acheter cette semaine.</p>
 ${TRIZ.map(([z, l, ex]) => { const Z = L.filter(x => triZone(x) === z); if (!Z.length) return ''; const all = Z.every(x => TRI.has(x.k));
  return `<section class="tf-triz"><div class="row" style="justify-content:space-between;align-items:baseline;margin:14px 0 6px;gap:8px"><h4 style="margin:0">${l}${ex ? ` <small class="mut" style="font-weight:400">${ex}</small>` : ''}</h4><button class="tf-implnk" data-rp="triall" data-z="${z}">${all ? 'Tout décocher' : 'J’ai tout'}</button></div>
  <div class="chips tf-tric" style="flex-wrap:wrap" role="group" aria-label="${l}">${Z.map(x => { const on = TRI.has(x.k); return `<button data-rp="trik" data-k="${esc(x.k)}" class="${on ? 'on' : ''}" aria-pressed="${on}">${on ? svg(IC.check, 15) + ' ' : ''}${esc(x.n)}</button>`; }).join('')}</div></section>`; }).join('')}
 <section class="tf-triz"><h4 style="margin:14px 0 6px">Autre chose à la maison ?</h4>
 ${TRIX.length ? `<div class="chips tf-tric" style="flex-wrap:wrap;margin-bottom:8px" role="group" aria-label="Ajoutés par toi">${TRIX.map((x, j) => `<button class="on" aria-pressed="true" data-rp="trixdel" data-i="${j}" aria-label="Retirer ${esc(x)}">${svg(IC.check, 15)} ${esc(x)}</button>`).join('')}</div>` : ''}
 <div class="row"><input id="rptri" placeholder="Ex. sel, 6 œufs, café" autocomplete="off" enterkeyhint="done" aria-label="Ajouter ce que tu as à la maison"><button class="tf-mic" data-rp="mic" data-t="tri" aria-pressed="false" aria-label="Dicter">${svg(IC.mic)}</button><button class="p" data-rp="trixadd" aria-label="Ajouter">${svg(IC.plus)}</button></div>
 <p class="mut" id="rptritip" style="margin:6px 0 0;font-size:var(--t-s)">Écris ou dicte, plusieurs d’un coup : « sel, poivre et café ».</p></section>
 <div class="tf-trib"><button class="p big" data-rp="triok">${n ? `C’est bon · ${n} en moins à acheter` : 'Je n’ai rien de tout ça'}</button></div>`;
}
function triOk() {
 const L = triItems().filter(x => TRI?.has(x.k)), st = stock(), o = { 'mxtri.ok': 1 }, avant = { 'mxtri.ok': S().mxtri?.ok };
 L.forEach(x => { const cur = st[x.k]; avant[`mxst.${x.k}`] = cur; o[`mxst.${x.k}`] = { n: cur?.n || x.n.replace(/ halal$/, ''), g: Math.round((cur?.g || 0) + x.g), z: cur?.z || triZone(x) }; });
 TRIX.forEach(v => { const r = stOp(v); if (!(`mxst.${r.k}` in avant)) avant[`mxst.${r.k}`] = st[r.k]; const prev = o[`mxst.${r.k}`]; o[`mxst.${r.k}`] = prev ? { ...prev, g: prev.g + r.x.g - (st[r.k]?.g || 0) } : r.x; });
 const nb = L.length + TRIX.length;
 MM()?.setMany?.(o); closePick(); MM()?.rerender?.();
 MM()?.toast?.(nb ? `${nb} article${nb > 1 ? 's' : ''} rangé${nb > 1 ? 's' : ''} au placard : ta liste est à jour` : 'C’est noté', nb ? { label: 'Annuler', fn: () => { MM()?.setMany?.(avant); MM()?.rerender?.(); } } : undefined);
}
/* Texte écrit ou dicté : ce qui est déjà dans la feuille est coché, le reste est ajouté en plus */
function triAdd(txt) {
 const i = $('#rptri'), v = (txt ?? i?.value ?? '').trim(); if (!v || !TRI) { MM()?.toast?.('Écris d’abord ce que tu veux ajouter'); return i?.focus(); }
 const L = triItems(), MOT = t => MOTS(t)[0];
 decoupe(v, true).forEach(x => { const m = L.find(y => slug(y.n.replace(/ halal$/, '')) === slug(x.n)) || L.find(y => memeNom(y.n, x.n)) || L.find(y => MOT(y.n) && MOT(y.n) === MOT(x.n));
  if (m) TRI.add(m.k); else { const t = x.q ? `${x.q} ${x.n.charAt(0).toLowerCase()}${x.n.slice(1)}` : x.n; if (!TRIX.some(y => slug(y) === slug(t))) TRIX.push(t); } });
 triRedraw('#rptri'); window.FB?.go?.('set');
}
const triRedraw = (sel) => { const y = $('#rpm .sheet')?.scrollTop; triSheet(); const s2 = $('#rpm .sheet'); if (s2) s2.scrollTop = y; if (!VOX.on) $(sel)?.focus(); };

/* ---------- Feuille de choix des plats ---------- */
let F = 'tout', SEL = null, VF = '', MOM = '', QS = '';
/* Filtre « Par viande » : chaque plat à viande au choix est montré dans cette viande, plus les plats qui l'ont déjà */
const VFS = [['poulet', 'Poulet'], ['boeuf', 'Bœuf'], ['porc', 'Porc'], ['dinde', 'Dinde'], ['poisson', 'Poisson, crevettes'], ['vege', 'Végé']];
const VFRE = { poulet: /poulet/, boeuf: /boeuf/, porc: /porc|jambon|bacon|lardon|chorizo|rosette/, dinde: /dinde/ };
function vMeat(d, m) {
 if (d.vf) { const o = m === 'poisson' ? 'crevettes' : m === 'vege' ? (d.vf === 'h' ? 'vege' : 'tofu') : m, v = variante(d, o); return v ? [v] : []; }
 if (m === 'poisson') return d.tags.includes('poisson') ? [d] : [];
 if (m === 'vege') return d.tags.includes('vege') && !d.tags.includes('viande') && !d.tags.includes('poisson') ? [d] : [];
 return Object.keys(d.ing).some(n => VFRE[m].test(nrm(n))) ? [d] : [];
}
/* Choix de la viande : une rangée de pastilles sous le plat (feuille de choix) ou en haut de la fiche recette */
function vChips(d, who, fiche) {
 const nom = esc(d.tpl.replace(/\s*\{(V|au|de)\}\s*/g, ' ').trim());
 return `<label class="tf-vsel${fiche ? ' fiche' : ''}"><span>${fiche ? 'Choisis ta viande' : 'Ta viande'}</span><select data-rpc="vset" data-id="${d.base}" aria-label="Viande pour ${nom}">${d.vopts.map(o => { const v = variante(d, o), no = refus(v, who).length;
  return `<option value="${o}"${d.v === o ? ' selected' : ''}>${esc(VOPT[d.vf][o].c)}${fiche ? ` · ${v.kcal} kcal · ${v.p} g de protéines` : ''}${no ? ' (ne convient pas)' : ''}</option>`; }).join('')}</select></label>`;
}
/* Recherche sans résultat : proposer de créer la recette, le nom déjà rempli */
const creerBtn = q => { const n = q.trim(); return n ? `<button class="opt ux-opt tf-addpl tf-creer" data-rg="creer" style="margin-top:8px"><span class="oi">${svg(IC.plus)}</span><span class="grow"><b>Créer la recette « ${esc(n)} »</b><small>Le nom est déjà rempli, ajoute les ingrédients</small></span></button>` : ''; };
/* Modifier une recette : réservé au compte qui l'a créée (x.par). Les recettes reçues (publiques ou par lien) ne sont jamais modifiables.
   Les recettes d'avant (sans x.par) : le responsable du foyer. */
let BOSS = null, BOSSK = '';
function peutModifier(d) {
 const x = d?.mine && S().mxpl?.[d.mine]; if (!x || x.de || /^Partagé/.test(x.src || '')) return false;
 const M = MM(); if (x.par) return x.par === M?.uid?.();
 if (!M?.tf?.boss) return true;
 const k = M.uid?.() || ''; if (BOSSK !== k) { BOSSK = k; BOSS = null; M.tf.boss().then(b => { BOSS = b; if (b && REC && $('#rpm .sheet')) recette(); }).catch(() => { BOSSK = ''; }); }
 return BOSS === true;
}
function modifier(id) {
 const x = S().mxpl?.[id], d = byId('u' + id); if (!x || !peutModifier(d)) return;
 const from = REC?.from; ICAT = null; window.MX?.xtLoad?.(); OFFR = null; IMP = null;
 NEW = { edit: id, nom: x.nom, rows: Object.entries(x.ing).map(([n, g]) => ({ n, g: String(g) })), q: '', et: [...(x.et || [])], ph: x.ph || '', nut: { ...(x.nut || {}) }, mac: { ...(x.mac || {}) }, pub: false, live: false,
  retour: () => { NEW = null; REC = { id: 'u' + id, from }; recette(); } };
 sheetNew(); $('#rpnom')?.focus();
 /* la version publique est-elle toujours en ligne ? (retirée depuis un autre appareil, on ne la remet pas sans le demander) */
 if (x.pub && MM()?.fn) { const N = NEW; pubRpc('tf_pub_liste3', { p_q: x.nom, p_tri: 'new', p_periode: 'tout', p_lim: 30 }).then(L => { N.vu = true; if (NEW !== N || !(L || []).some(c => c.id === x.pub && c.mine)) return; N.live = N.pub = true; const f = document.activeElement, k = f?.id; sheetNew(); if (k) $('#' + k)?.focus(); }).catch(() => {}); }
}
function creerDepuis() {
 const g = GS, nr = NR;
 let q, retour;
 if (g) { q = g.q; GS = null; retour = () => { NEW = null; GS = g; slotSheet(); }; }
 else if (nr) { q = nr.q; NR = null; closePick(); openPick(); ADD = 'livre'; retour = () => { closePick(); openNos(); NR.q = q; nosSheet(); }; }
 else if ($('#rpm')) { q = QS; retour = () => { NEW = null; sheet(); }; }
 else { q = RT.q; openPick(); ADD = 'livre'; retour = () => closePick(); }
 const n = q.trim().slice(0, 60).trim(); ICAT = null; window.MX?.xtLoad?.(); OFFR = null; IMP = null;
 NEW = { nom: n.charAt(0).toUpperCase() + n.slice(1), rows: [], q: '', retour, slot: g };
 sheetNew(); $('#rpis')?.focus();
}
/* Les filtres se rangent derrière un « + » à côté de la recherche ; il reste coloré quand un filtre agit */
let FO = false;
const plusF = (attr, ouvert, actif) => `<button class="tf-fbtn${actif ? ' on' : ''}${ouvert ? ' ouvert' : ''}" ${attr} aria-expanded="${!!ouvert}" aria-label="Filtres${actif ? ' (actifs)' : ''}">${svg(IC.plus, 22)}</button>`;
function sheet() {
 const who = plan().who, L = (VF ? allPlats().flatMap(d => vMeat(d, VF)) : allPlats()).filter(trouve(QS)).filter(d => !MOM || (MOM === 'soir' ? d.tags.includes('soir') || (d.min && d.min <= 20 && d.kcal <= 500) : !d.tags.includes('soir'))).filter(d => F === 'tout' || (F === 'mine' ? !!d.mine : F === 'nos' ? enNos(d) : F === 'sanspates' ? !d.tags.includes('pates') : F === 'cinq' ? Object.keys(d.ing).length <= 5 : F === 'vchoix' ? !!d.vf : d.tags.includes(F))).map(d => ({ ...d, no: refus(d, who), yes: fans(d, who) })).sort((a, b) => (a.no.length > 0) - (b.no.length > 0) || b.yes.length - a.yes.length);
 const mine = allPlats().some(d => d.mine);
 const s = $('#rpm .sheet'); if (!s) return;
 s.innerHTML = `<div class="mx-top"><div class="row"><h3 class="grow" id="rpmt" style="margin:0">Mes plats de la semaine${SEL.length ? ` · ${SEL.length}` : ''}</h3><button class="tf-x" data-rp="close" aria-label="Fermer">${svg(IC.x)}</button></div>
  </div>
  <div class="tf-srow"><div class="tf-srch">${svg(IC.search, 18)}<input id="rpq" type="search" value="${esc(QS)}" placeholder="Chercher un plat" autocomplete="off" aria-label="Chercher un plat"></div>${plusF('data-rp="fo"', FO, !!(MOM || VF || F !== 'tout'))}</div>
  <div class="tf-fpan"${FO ? '' : ' hidden'}>
  <div class="seg tf-mom" role="group" aria-label="Filtrer les plats">${[['tout', 'Tous'], ['midi', 'Midi'], ['soir', 'Soir'], ['mine', 'Mes plats']].map(([k, l]) => { const on = k === 'tout' ? !MOM && F !== 'mine' : k === 'mine' ? F === 'mine' : MOM === k; return `<button data-rp="top" data-v="${k}" class="${on ? 'on' : ''}" aria-pressed="${on}">${l}</button>`; }).join('')}</div>
  ${(() => { const BAS = ['tout', 'mine'], chip = ([k, l]) => `<button data-rp="f" data-v="${k}" class="${F === k ? 'on' : ''}" aria-pressed="${F === k}">${l}</button>`; return `<label class="tf-vsel tf-vfr"><span>Par viande</span><select data-rpc="vf" aria-label="Montrer les plats avec une viande">${[['', 'Toutes les viandes'], ...VFS].map(([k, l]) => `<option value="${k}"${VF === k ? ' selected' : ''}>${l}${k ? ` (${allPlats().flatMap(d => vMeat(d, k)).length} plats)` : ''}</option>`).join('')}</select></label>
   <div class="chips" style="flex-wrap:wrap">${FILTRES.filter(x => !BAS.includes(x[0])).map(chip).join('')}</div>
   <div class="row tf-rand"><button data-rp="rand" data-v="tout">${svg(IC.dice, 18)} Au hasard</button><button data-rp="rand" data-v="mine" ${mine ? '' : 'disabled'}>${svg(IC.dice, 18)} Au hasard dans mes plats</button></div>`; })()}</div>${REGINFO[F] ? `<p class="tf-reginfo">${REGINFO[F]}</p>` : ''}
  <ul class="tf-lib"><li class="tf-addli">${addRow()}</li>${L.map(d0 => { const sv = d0.vf && SEL.find(x => baseOf(x) === (d0.base || d0.id)), d = sv ? { ...byId(sv), no: refus(byId(sv), who), yes: fans(byId(sv), who) } : d0, on = !!sv || SEL.includes(d.id), mq = dispo(d).m.length; return `<li${d.vf ? ' class="tf-vli"' : ''}><button data-rp="tog" data-id="${d.id}" class="${on ? 'on' : ''}" aria-pressed="${on}">
   <span class="tf-ck">${on ? svg(IC.check, 18) : ''}</span>${th(d)}<span class="grow"><b>${esc(d.nom)}${coeur(enNos(d))}</b><small class="mut">${d.kcal} kcal · ${d.p} g protéines · ${d.min ? `${svg(IC.clock, 14)} ${d.min} min` : 'mon plat'}${F === 'diab' && d.g != null ? ` · ${d.g} g de glucides` : d.tags.includes('leger') ? ' · léger' : ''}</small>${regBadges(d)}${d.vf && !on ? `<small class="tf-vhint">${svg(IC.swap || IC.chev, 14)} Viande au choix : ${esc(d.vopts.map(o => VOPT[d.vf][o].V.toLowerCase()).join(', '))}</small>` : ''}<small class="tf-mq ${mq ? '' : 'ok'}">${mq ? `${mq} ingrédient${mq > 1 ? 's' : ''} à acheter` : 'Tout au placard'}</small>${d.no.length ? `<small class="tf-no">Ne convient pas à ${esc(d.no.join(', '))}</small>` : d.yes.length ? `<small class="tf-yes">Plaît à ${esc(d.yes.join(', '))}</small>` : ''}</span></button><button class="tf-rec" data-rp="rec" data-id="${d.id}" aria-label="Voir la recette : ${esc(d.nom)}">${svg(IC.book, 18)}<span>Recette</span></button>${d.mine ? `<button class="tf-x tf-del" data-rp="delpl" data-id="${esc(d.mine)}" aria-label="Supprimer ${esc(d.nom)}">${svg(IC.x, 16)}</button>` : ''}${d.vf && on ? vChips(d, who) : ''}</li>`; }).join('')}</ul>
  ${!L.length && QS.trim() ? `<p class="mut" role="status">Aucun plat trouvé.</p>${creerBtn(QS)}` : ''}
  <button class="p big" data-rp="ok" ${SEL.length ? '' : 'disabled'} style="position:sticky;bottom:0;margin-top:10px">${SEL.length ? `Valider ${SEL.length} plat${SEL.length > 1 ? 's' : ''}` : 'Touche un plat pour valider'}</button>`;
}
/* Repères des régimes : pastilles sur les plats et explication sous les filtres */
const vHint = d => d?.vf ? '<small class="tf-vhint">Viande au choix</small>' : '';
/* Repères des cartes et des fiches : « Glucides maîtrisés » (filtre Diabète, en bleu) et « Sans gluten » (en orange) */
const sgBadge = d => (d?.tags?.includes('diab') ? '<span class="tf-sgb tf-dib">Glucides maîtrisés</span>' : '') + (d?.tags?.includes('sg') ? '<span class="tf-sgb">Sans gluten</span>' : '');
const regBadges = d => { const b = [d.tags.includes('vegan') ? 'Vegan' : '', d.tags.includes('diab') ? 'Glucides maîtrisés' : '', d.tags.includes('sg') ? 'Sans gluten' : ''].filter(Boolean); return b.length ? `<span class="tf-regb">${b.map(x => `<i>${x}</i>`).join('')}</span>` : ''; };
const REGINFO = {
 diab: 'Glucides maîtrisés : 50 g max la portion, féculents complets ou légumineuses, beaucoup de légumes et pas de sucre ajouté. Ça ne remplace pas les conseils de ton médecin.',
 vegan: '100 % végétal : ni viande, ni poisson, ni œufs, ni produits laitiers, ni miel. Les protéines viennent du soja et des légumineuses.',
 sg: 'Sans blé, orge, seigle ni avoine. Vérifie les étiquettes (charcuterie, bouillon, moutarde, épices). En cas de maladie cœliaque, demande conseil à ton médecin.'
};
/* Produits qui peuvent cacher du gluten selon la marque : on le rappelle sur la fiche d'un plat « sans gluten » */
const PEUT_GLUTEN = /jambon|lardon|bacon|chorizo|rosette|saucisse|merguez|tranches\)|moutarde|pesto|houmous|chocolat|mayonnaise|tofu fumé|tempeh|whey|soja texturées|chips|tamari|sans gluten|polenta|sarrasin|beurre de cacahuète/i;
const PEUT_ETAPE = [['bouillon', /bouillon/i], ['curry et épices', /curry|épices|garam|tandoori/i], ['moutarde', /moutarde/i], ['sauce soja (à prendre sans gluten)', /sauce soja(?! sans)/i]];
function avisSG(d, et) {
 /* seulement quand le sans gluten concerne quelqu'un : un profil du foyer, ou le filtre choisi */
 if (!d.tags.includes('sg') || !(F === 'sg' || RT.e === 'sg' || GS?.e === 'sg' || profils().some(p => p.nogo.includes('gluten')))) return '';
 const L = Object.keys(d.ing).filter(n => PEUT_GLUTEN.test(n)).map(n => n.toLowerCase()), t = (et || []).join(' ');
 for (const [l, re] of PEUT_ETAPE) if (re.test(t) && !L.some(x => x.includes(l))) L.push(l);
 return L.length ? `<p class="tf-reginfo">Sans gluten : vérifie sur l’étiquette que ça n’en contient pas (${esc(L.join(', '))}).</p>` : '';
}
/* Fiche recette : ingrédients pour les repas de la semaine, comparés au placard */
let REC = null;
function besoinPlat(d, pl = plan()) {
 const n = Math.max(1, slots(pl).filter(x => x === d.id).length || 2), f = factor(pl, d), st = stock();
 const rows = Object.entries(d.ing).map(([nom, g]) => { const need = g * f * n, x = st[cle(st, nom)], have = x?.u ? need : x?.g || 0; return { nom, need, have, manque: Math.max(0, need - have) }; });
 return { n, f, rows, manque: rows.filter(r => r.manque > 0.5) };
}
/* Badge « placard » là où l'on choisit un plat. Les fonds de placard (huile, moutarde, sauce soja) ne bloquent pas. */
const BESOINS_BASE = new Set(['Huile d’olive', 'Moutarde', 'Sauce soja', 'Sauce soja sans gluten (tamari)']);
function dispo(d, pl) {
 const b = besoinPlat(d, pl), tot = b.rows.filter(r => !BESOINS_BASE.has(r.nom)).length, m = b.manque.filter(r => !BESOINS_BASE.has(r.nom));
 return { tot, m, base: b.manque.filter(r => BESOINS_BASE.has(r.nom)) };
}
/* « Une grosse partie » : au moins 60 % des ingrédients (hors fonds de placard) */
function placardBadge(d) {
 if (!d?.ing || !Object.keys(stock()).length) return '';
 const { tot, m } = dispo(d), ai = tot - m.length; if (!tot) return '';
 return !m.length ? `<span class="tf-dp ok">${svg(IC.check, 13)} Tout au placard</span>` : ai / tot >= 0.6 ? `<span class="tf-dp part">${svg(IC.box, 13)} ${m.length <= 2 ? `Il manque ${m.length}` : `${ai}/${tot} au placard`}</span>` : '';
}
/* Idées de plats avec ce qu'il y a à la maison : au moins 60 % des ingrédients déjà là (comme la pastille), les plus complets d'abord.
   Les plats qui ne conviennent pas à quelqu'un qui mange sont écartés. */
function ideesPlacard() {
 const st = stock(); if (!Object.values(st).some(x => x?.g > 0)) return [];
 const pl = plan();
 return allPlats().filter(d => !refus(d, pl.who).length).map(d => { const { tot, m } = dispo(d, pl); return { d, tot, m, ai: tot - m.length }; })
  .filter(x => x.ai > 0 && x.ai / x.tot >= 0.6 && Object.keys(x.d.ing).some(n => !BESOINS_BASE.has(n) && st[cle(st, n)]?.g > 0))
  .sort((a, b) => a.m.length - b.m.length || b.ai - a.ai);
}
/* Quatre gestes sur chaque recette : garder, acheter, prévoir, envoyer */
const IC_CAL = '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>';
function actions(d) {
 const fav = enNos(d), prevu = d.dz ? petitsSem(plan().wk).includes(d.id) : REC.from === 'pick' ? !!SEL?.includes(d.id) : plan().d.includes(d.id);
 const b = (k, ic, l, lab, on) => `<button data-rg="${k}" data-id="${esc(d.id)}"${on === undefined ? '' : ` class="${on ? 'on' : ''}" aria-pressed="${on}"`} aria-label="${esc(lab)}">${svg(ic, 22)}<span>${l}</span></button>`;
 return `<div class="tf-4a" role="group" aria-label="Actions sur la recette">${b('fav', IC.heart, 'Favori', fav ? 'Favori : dans mon livre' : 'Ajouter à mes favoris (mon livre)', fav)}${b('qcrs', IC.cart, 'Courses', 'Ajouter les ingrédients à la liste de courses')}${b('qplan', IC_CAL, prevu ? 'Prévu' : 'Planifier', prevu ? 'Déjà prévu cette semaine' : 'Planifier dans ma semaine', prevu)}${b('qshare', IC.share, 'Partager', 'Partager la recette')}</div>`;
}
function rCourses(d) {
 const wk = plan().wk, prevu = d.dz ? petitsSem(wk).includes(d.id) : plan().d.includes(d.id);
 if (prevu) return MM()?.toast?.('Ce plat est dans ta semaine : ses ingrédients sont déjà sur ta liste');
 const st = stock(), rows = d.dz ? Object.entries(d.ing).map(([nom, g]) => ({ nom, manque: st[cle(st, nom)]?.u ? 0 : Math.max(0, g - (st[cle(st, nom)]?.g || 0)) })).filter(r => r.manque > 0.5) : besoinPlat(d).manque;
 if (!rows.length) return MM()?.toast?.('Tu as déjà tout au placard');
 const deja = new Set(Object.values(S().mxl || {}).filter(x => x?.n).map(x => slug(x.n))), o = {}; let t = Date.now();
 rows.filter(r => !deja.has(slug(r.nom))).forEach(r => { o[`mxl.a${(t++).toString(36)}`] = { n: r.nom, q: qty(r.nom, r.manque) }; });
 const ks = Object.keys(o); if (!ks.length) return MM()?.toast?.('Déjà sur ta liste de courses');
 MM()?.setMany?.(o); MM()?.toast?.(`${ks.length} ingrédient${ks.length > 1 ? 's' : ''} ajouté${ks.length > 1 ? 's' : ''} à tes courses`, { label: 'Annuler', fn: () => MM()?.setMany?.(Object.fromEntries(ks.map(k => [k, undefined]))) });
}
function rShare1(d) {
 if (!window.PT) return;
 const m = d.mine && S().mxpl?.[d.mine];
 window.PT.envoyer({ kind: 'semaine', recette: d.nom, titre: d.nom.slice(0, 80), sous: d.nom, rows: [{ k: d.id, l: d.nom, on: true, lock: true }],
  build: () => ({ n: 1, data: { plats: [m ? { nom: m.nom, own: JSON.parse(JSON.stringify({ nom: m.nom, ing: m.ing, et: m.et, min: m.min, nut: m.nut, mac: m.mac })) } : { id: d.id, nom: d.nom }] } }) });
}
/* Fiche d'un dessert : une portion, pas de répartition sur la semaine */
/* Grande image animée en haut de la fiche (photo du plat si c'est un plat à soi) ; mouvement.js */
const heros = d => { if (!window.MV || !window.DA) return ''; const ph = d.mine && S().mxpl?.[d.mine]?.ph, photo = jpg(ph); return MV.hero(d, { viz: photo ? 'viande' : vizKind(d), html: photo ? `<img src="${ph}" alt="">` : DA.svg(d), photo }); };
function recetteDessert(s, d) {
 const et = ETAPES[d.id], on = petitsSem(plan().wk).includes(d.id), no = refus(d, plan().who);
 s.innerHTML = `<div class="mx-top"><div class="row"><button class="tf-x" data-rp="close" aria-label="Fermer">${svg(IC.x)}</button><h3 class="grow" id="rpmt" style="margin:0">${esc(d.nom)}</h3></div>
  <p class="mut" style="margin:4px 0 0;font-size:var(--t-s)">${d.kcal} kcal · ${d.p} g de protéines${d.g != null ? ` · ${d.g} g de glucides` : ''} la portion · ${d.min} min${no.length ? ` · <span class="tf-no" style="display:inline">ne convient pas à ${esc(no.join(', '))}</span>` : ''}</p>${sgBadge(d)}</div>
  ${heros(d)}${actions(d)}
  ${avisSG(d, et)}
  <h4 class="tf-lab">Ingrédients pour 1 portion</h4>
  <ul class="tf-ing">${Object.entries(d.ing).map(([n, g]) => `<li><i class="tf-ia">${img(n)}</i><span>${esc(n)}</span><b>${esc(qtyD(n, g))}</b></li>`).join('')}</ul>
  <button class="big tf-cookb" data-rp="cookone">${svg(IC.clock, 18)} Mode cuisine : une étape à la fois</button><h4 class="tf-lab">Préparation</h4><ol class="tf-steps">${et.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
  <button class="${on ? '' : 'p '}big" data-rp="ptog" data-id="${esc(d.id)}" aria-pressed="${on}" style="position:sticky;bottom:0;margin-top:12px">${on ? 'Retirer de ma semaine' : `${svg(IC.plus)} Ajouter à ma semaine`}</button>`;
}
function recette() {
 const s = $('#rpm .sheet'), d = byId(REC?.id); if (!s || !d) return;
 if (d.dz) return recetteDessert(s, d);
 const b = besoinPlat(d), et = d.mine ? (S().mxpl?.[d.mine]?.et || []) : etapesOf(d), on = SEL?.includes(d.id), who = plan().who, no = refus(d, who), slot = REC.from === 'slot' && !!GS;
 s.innerHTML = `<div class="mx-top"><div class="row"><button class="tf-x" ${slot ? 'data-rg="rgback" aria-label="Retour aux plats"' : `data-rp="${REC.from === 'pick' ? 'back' : 'close'}" aria-label="${REC.from === 'pick' ? 'Retour aux plats' : 'Fermer'}"`}>${svg(slot || REC.from === 'pick' ? IC.back : IC.x)}</button><h3 class="grow" id="rpmt" style="margin:0">${esc(d.nom)}</h3></div>
  <p class="mut" style="margin:4px 0 0;font-size:var(--t-s)">${d.kcal} kcal · ${d.p} g de protéines${d.g != null ? ` · ${d.g} g de glucides` : ''} la portion${d.min ? ` · ${d.min} min` : ''}${no.length ? ` · <span class="tf-no" style="display:inline">ne convient pas à ${esc(no.join(', '))}</span>` : ''}</p>${sgBadge(d)}</div>
  ${heros(d)}${slot ? '' : actions(d)}
  ${!slot && peutModifier(d) ? `<button class="big" data-rp="modif" data-id="${esc(d.mine)}">Modifier ma recette</button>` : ''}
  ${d.vf ? vChips(d, who, 1) : ''}
  ${avisSG(d, et)}
  ${echanges(d)}
  <div class="tf-dispo ${dispo(d).m.length ? 'w' : 'ok'}" role="status">${dispo(d).m.length ? `${svg(IC.cart, 18)} Il manque ${b.manque.length} ingrédient${b.manque.length > 1 ? 's' : ''} au placard : ${esc(b.manque.map(r => r.nom.toLowerCase()).join(', '))}.` : `${svg(IC.check, 18)} Tu as tout au placard pour ce plat${b.manque.length ? ` (vérifie juste : ${esc(b.manque.map(r => r.nom.toLowerCase()).join(', '))})` : ''}.`}</div>
  ${parts(d)}
  ${boostCard(d)}
  <h4 class="tf-lab">Ingrédients pour ${b.n} repas${b.f !== 1 ? ` de ${String(Math.round(b.f * 10) / 10).replace('.', ',')} portion${b.f >= 2 ? 's' : ''}` : ''}</h4>
  <ul class="tf-ing">${b.rows.map(r => `<li class="${r.manque > 0.5 ? 'manque' : ''}"><i class="tf-ia">${img(r.nom)}</i><span>${esc(r.nom)}</span><b>${esc(qty(r.nom, r.need))}</b><small>${r.manque > 0.5 ? (r.have > 0.5 ? `manque ${esc(qty(r.nom, r.manque))}` : 'à acheter') : 'au placard'}</small></li>`).join('')}</ul>
  ${et.length ? `${slot ? '' : `<button class="big tf-cookb" data-rp="cookone">${svg(IC.clock, 18)} Mode cuisine : une étape à la fois</button>`}<h4 class="tf-lab">Préparation</h4><ol class="tf-steps">${et.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : `<p class="mut" style="font-size:var(--t-s)">Pas d’étapes écrites pour ce plat.</p>`}
  ${d.mine ? '' : `<div id="avis" data-plat="${esc(d.id)}"></div>`}
  ${REC.from === 'pick' ? `<button class="${on ? '' : 'p '}big" data-rp="rectog" style="position:sticky;bottom:0;margin-top:12px">${on ? 'Retirer de ma semaine' : `${svg(IC.plus)} Ajouter à ma semaine`}</button>` : ''}
  ${slot ? `<button class="p big" data-rg="mettre" data-id="${esc(d.id)}" style="position:sticky;bottom:0;margin-top:12px">${svg(IC.plus)} Mettre ${J7[+GS.k[1]].toLowerCase()} ${GS.k[0] === 'l' ? 'midi' : 'soir'}</button>` : ''}`;
 if (!d.mine) window.AVIS?.mount(String(d.id));
}
function parts(d) {
 const pp = parPersonne(d.id); if (!pp || !pp.pers.length) return '';
 const P = pp.pers, low = t => esc(t.charAt(0).toLowerCase() + t.slice(1));
 return `<h4 class="tf-lab">Dans l’assiette, à chaque repas</h4>
  <div class="tf-pp" role="region" aria-label="Poids par personne" tabindex="0"><table><thead><tr><th scope="col"><span class="sr">Ingrédient</span></th>${P.map(p => `<th scope="col">${esc(p.name)}</th>`).join('')}</tr></thead>
  <tbody>${pp.ings.map((i, k) => `<tr><th scope="row">${esc(i.nom)}</th>${P.map(p => { const x = p.items[k]; return `<td><b>${esc(x.txt)}</b>${x.cuit ? '<small>cuit</small>' : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
  ${pp.cuire.length ? `<div class="tf-acuire"><b>À cuire pour ${pp.n > 1 ? `les ${pp.n} repas` : `le repas`}</b><ul>${pp.cuire.map(c => `<li><b>${esc(c.nom)}</b> : ${esc(c.cru)} avant cuisson, environ ${esc(c.cuit)} après</li>`).join('')}</ul><small>Pèse cru, cuis le tout, puis pèse ta part et celle de chacun dans les boîtes.</small></div>` : ''}`;
}
const recSrc = id => document.querySelector(`#app [data-rp=rec][data-id="${CSS.escape(String(id))}"]`) || lastFocus;
function openRec(id, from) {
 if (from === 'view') { lastFocus = document.activeElement; document.body.insertAdjacentHTML('beforeend', `<div id="rpm" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rpmt"></div></div>`); }
 REC = { id, from }; recette(); $('#rpm .sheet').scrollTop = 0; if (from === 'view' && !window.MV?.ouvreFiche?.(recSrc(id), $('#rpm .sheet'))) window.ANIM?.grow?.(recSrc(id), $('#rpm .sheet')); $('#rpm [data-rp=back], #rpm [data-rp=close]')?.focus();
}
/* Création d'un plat : nom, ingrédients et grammes pour une portion, calcul en direct */
let NEW = null, IMP = null;
/* Cuit ou cru : poids cuit → poids cru (riz ×2,6, pâtes ×2,3, viande −25 %…). 1 = pas de différence, le choix n'est pas proposé */
const CUISSON = [[/^polenta$/, 4], [/\b(cuit|cuite|cuits|cuites|conserve|roti|rotie|grille|grillee|cuisine|puree|compote|surgele)\b/, 1], [/\briz\b/, 2.6], [/\b(pates|spaghetti|tagliatelle|penne|coquillette|macaroni|nouille|lasagne|gnocchi)/, 2.3],
 [/\b(quinoa|boulgour|semoule|couscous|ble|epeautre|sarrasin|orge|millet|polenta)\b/, 2.5], [/\b(lentille|pois chiche|haricot (rouge|blanc|sec)|flageolet|pois casse|feve)/, 2.5], [/\bflocons? d.avoine\b/, 3],
 [/\b(poulet|dinde|boeuf|porc|veau|agneau|canard|steak|hache|escalope|saucisse|merguez|chipolata|filet mignon|cote|roti|lardon|viande)/, 0.75],
 [/\b(saumon|thon frais|cabillaud|colin|merlu|lieu|truite|dorade|bar|sardine|maquereau|crevette|poisson|calamar|moule|gambas)/, 0.8], [/\bchampignon/, 0.6], [/\bepinard/, 0.8],
 [/\b(courgette|aubergine|poivron|brocoli|chou|haricot vert|carotte|oignon|poireau|tomate fraiche|petits? pois|butternut|potiron|potimarron|celeri|navet|asperge)/, 0.9]];
const cuisF = n => { const t = nrm0(n).replace(/[^a-z0-9]+/g, ' '); for (const [re, f] of CUISSON) if (re.test(t)) return f; return 1; };
/* grammes crus d'une ligne (ce que l'app garde pour la liste de courses et les calculs) */
const gCru = r => { const g = +String(r.g).replace(',', '.') || 0; return r.c ? g / cuisF(r.n) : g; };
const ingNew = (round) => { const ing = {}; NEW.rows.forEach(r => { const g = gCru(r); if (ING[r.n] && g > 0) ing[r.n] = (ing[r.n] || 0) + g; }); if (round) for (const n in ing) ing[n] = Math.round(ing[n]); return ing; };
/* Recherche d'ingrédients en tapant : ingrédients des plats puis aliments courants (accents, pluriels et une faute tolérés) */
let ICAT = null;
/* Tous les aliments de l'app : ingrédients des plats, puis mes produits scannés, produits du foyer et aliments courants (journal) */
const EXT = {};
const fromFood = f => [f.name, +f.per100.kcal || 0, +f.per100.p || 0, f.per100.c == null ? null : +f.per100.c, f.per100.f == null ? null : +f.per100.f, +f.serving || 0, f.servingLabel || ''];
const icat = () => {
 if (ICAT) return ICAT; const N = window.MATCH?.norm || (t => nrm0(t)), seen = new Set(Object.keys(ING).map(N));
 const cat = window.MX?.catalog?.() || (window.ALIM || []).map(a => ({ name: a[0], per100: { kcal: a[1], p: a[2], c: a[3], f: a[4] }, serving: a[5], servingLabel: a[6] }));
 const out = Object.keys(ING).map(n => ({ name: n, ing: 1 }));
 cat.forEach(f => { if (!f?.name || !f.per100) return; const k = N(f.name); if (seen.has(k)) return; seen.add(k); out.push({ name: f.name, a: fromFood(f), brand: f.brand || '', mine: !f.base }); });
 return (ICAT = out);
};
function iSearch(q) {
 const N = window.MATCH?.norm || (t => nrm0(t).replace(/[^a-z0-9]+/g, ' ').trim()), qn = N(q); if (!qn) return [];
 const qw0 = qn.split(' ').filter(Boolean), qw1 = qw0.filter(x => !/^(de|du|des|d|la|le|les|l|au|aux|a|et|en|avec)$/.test(x)), qw = qw1.length ? qw1 : qw0, sg = w => w.length > 3 ? w.replace(/[sx]$/, '') : w, used = new Set(NEW?.rows.map(r => r.n));
 const hits = []; icat().forEach((c, i) => { const n = N(c.name), ws = n.split(' '); let s = 0;
  if (!qw.every(w => ws.some(x => x.startsWith(sg(w)) || sg(x) === sg(w)))) return;
  s = (c.ing ? 4 : 0) + (n.startsWith(qn) ? 2 : ws[0].startsWith(sg(qw[0])) ? 1 : 0) - n.length / 100; hits.push({ c, s }); });
 hits.sort((a, b) => b.s - a.s); let out = hits.map(h => h.c);
 if (out.length < 4 && window.MATCH?.rank) { const fz = MATCH.rank(q, icat(), 8).filter(c => !out.includes(c)); out = [...out, ...fz]; }
 return out.filter(c => !used.has(c.name)).slice(0, 8);
}
/* Valeurs pour 100 g d'un ingrédient [kcal, prot, gluc, lip] (gluc et lip null si inconnus) et quantité proposée pour une portion */
let ALOBJ = null;
const alimOf = n => EXT[n] || (window.ALIM || []).find(a => a[0] === n);
function v100(n) {
 const i = ING[n], m = MAC[n], a = alimOf(n);
 if (m && i) return [i[0], i[1], m[0], m[1]];
 if (a) return [a[1], a[2], a[3], a[4]];
 if (!i) return null;
 // ingrédient importé : glucides et lipides de l'aliment courant le plus proche, si ses kcal collent
 ALOBJ = ALOBJ || (window.ALIM || []).map(x => ({ name: x[0], a: x }));
 const b = window.MATCH?.best?.(n, ALOBJ), x = b?.s >= 0.75 ? b.f.a : null;
 return x && Math.abs(x[1] - i[0]) <= Math.max(25, i[0] * 0.25) ? [i[0], i[1], x[3], x[4]] : [i[0], i[1], null, null];
}
function propG(n) {
 const m = MAC[n], a = alimOf(n), i = ING[n];
 if (m) return { g: m[2], l: m[3] };
 if (a && a[5]) return { g: a[5], l: a[6] || '' };
 if (i?.[3]) return { g: i[3], l: '1 pièce' };
 return { g: 100, l: '' };
}
const dec1 = x => String(Math.round(x * 10) / 10).replace('.', ',');
/* « 110 kcal · P 23 · G 0 · L 1,5 » (G et L omis si inconnus) */
const vTxt = (v, g = 100) => v ? [`${Math.round(v[0] * g / 100)} kcal`, `P ${dec1(v[1] * g / 100)}`, v[2] == null ? '' : `G ${dec1(v[2] * g / 100)}`, v[3] == null ? '' : `L ${dec1(v[3] * g / 100)}`].filter(Boolean).join(' · ') : '';
const vAria = (v, g = 100) => v ? `${Math.round(v[0] * g / 100)} kilocalories, ${dec1(v[1] * g / 100)} grammes de protéines${v[2] == null ? '' : `, ${dec1(v[2] * g / 100)} de glucides`}${v[3] == null ? '' : `, ${dec1(v[3] * g / 100)} de lipides`}` : '';
let ISUG = [];
/* Recherche en ligne (Open Food Facts) en plus, après une courte pause de frappe */
let OFFR = null, OFFT = 0;
function offAsk(q) {
 clearTimeout(OFFT); const t = String(q || '').trim();
 if (t.length < 3 || !window.MX?.offSearch) { OFFR = null; return; }
 if (OFFR?.q === t && (OFFR.r || OFFR.busy)) return;
 OFFR = { q: t, busy: true };
 OFFT = setTimeout(async () => {
  let r = null, err = ''; try { r = await MX.offSearch(t); } catch (e) { err = navigator.onLine ? 'La recherche en ligne ne répond pas.' : 'Pas de réseau : seulement les aliments de l’app.'; }
  if (!NEW || (NEW.q || '').trim() !== t) return;
  OFFR = { q: t, r: (r || []).filter(f => f.name && f.per100).slice(0, 6), err };
  const l = $('#rpisl'), act = document.activeElement?.id; if (l) l.innerHTML = iSugHTML(NEW.q); if (act && act !== 'rpis') $('#' + act)?.focus();
 }, 650);
}
function iSugHTML(q) {
 ISUG = iSearch(q); if (!String(q).trim()) return '';
 const t = String(q).trim(), on = OFFR?.q === t ? OFFR : null, used = new Set(NEW?.rows.map(r => r.n)), loc = new Set(ISUG.map(c => (window.MATCH?.norm || nrm0)(c.name)));
 const offs = (on?.r || []).map(f => ({ name: f.brand && !nrm0(f.name).includes(nrm0(f.brand)) ? `${f.name} (${f.brand})`.slice(0, 70) : f.name.slice(0, 70), a: fromFood(f), off: 1 })).filter(c => !used.has(c.name) && !loc.has((window.MATCH?.norm || nrm0)(c.name)));
 const nLoc = ISUG.length; ISUG = [...ISUG, ...offs];
 const offHead = offs.length ? `<li class="tf-ish" role="presentation">En ligne · Open Food Facts</li>` : on?.busy ? `<li class="tf-ish tf-isbusy" role="status">Recherche en ligne…</li>` : on?.err && !nLoc ? `<li class="tf-isno mut" role="status">${esc(on.err)}</li>` : '';
 if (!ISUG.length) return on?.busy ? offHead : `<li class="tf-isno mut">Rien trouvé pour « ${esc(q)} ». Essaie un mot plus simple (ex. « poulet », « riz »).</li>${offHead}`;
 return ISUG.map((c, k) => { const v = c.ing ? v100(c.name) : [c.a[1], c.a[2], c.a[3], c.a[4]], pg = c.ing ? propG(c.name) : { g: c.a[5] || 100, l: c.a[6] || '' }; return (k === nLoc ? offHead : '') + `<li><button type="button" class="tf-isug" data-rp="ipick" data-k="${k}" id="rpis-${k}" aria-label="${esc(c.name)}, pour 100 g : ${vAria(v)}. Quantité proposée ${Math.round(pg.g)} grammes"><span class="grow">${esc(c.name)}<small class="mut tf-isv">${c.brand ? `${esc(c.brand)} · ` : c.mine ? 'Mes produits · ' : ''}100 g : ${vTxt(v)}</small></span><small class="tf-isq">${Math.round(pg.g)} g${pg.l ? `<br><span class="mut">${esc(pg.l)}</span>` : ''}</small></button></li>`; }).join('') + (nLoc === ISUG.length ? offHead : '');
}
function iPick(k) {
 const c = ISUG[k]; if (!c || !NEW) return;
 if (!c.ing) { const nut = [c.a[1], c.a[2], RP_RAY(c.name)]; ING[c.name] = nut; EXT[c.name] = c.a; NEW.nut = { ...(NEW.nut || {}), [c.name]: nut }; NEW.mac = { ...(NEW.mac || {}), [c.name]: c.a.slice(3, 7) }; ICAT = null; }
 OFFR = null; clearTimeout(OFFT);
 const g = c.ing ? propG(c.name).g : (c.a[5] || 100);
 NEW.rows = NEW.rows.filter(r => r.n); NEW.rows.push({ n: c.name, g: String(Math.round(g)) }); NEW.q = '';
 sheetNew(); const i = $(`#rpm [data-rpi=g][data-i="${NEW.rows.length - 1}"]`); i?.focus(); i?.select?.();
}
const RP_RAY = n => { const t = nrm0(n); return /poulet|dinde|boeuf|porc|veau|agneau|steak|viande|saucisse|merguez|jambon|lardon/.test(t) ? 'Boucherie' : /saumon|thon|cabillaud|crevette|poisson|colin|sardine|maquereau/.test(t) ? 'Poissonnerie'
 : /lait|yaourt|fromage|creme|beurre|oeuf|skyr|feta|mozzarella|emmental/.test(t) ? 'Frais' : /pomme|banane|tomate|salade|courgette|carotte|oignon|poivron|legume|fruit|champignon|epinard|brocoli|avocat|citron|ail|herbe/.test(t) ? 'Fruits et légumes' : 'Épicerie'; };
/* Import d'une recette : lien (lu par le serveur) ou texte collé (description de la vidéo) */
function sheetImp() {
 const s = $('#rpm .sheet'); if (!s) return;
 s.innerHTML = `<div class="mx-top"><div class="row"><h3 class="grow" id="rpmt" style="margin:0">Importer une recette</h3><button class="tf-x" data-rp="back" aria-label="Retour">${svg(IC.x)}</button></div></div>
  <p class="mut" style="margin:4px 0 10px;font-size:var(--t-s)">Colle le lien d’une vidéo TikTok ou Instagram, ou d’une recette Marmiton, 750g, CuisineAZ… On récupère les ingrédients, les étapes, et on calcule les kcal et protéines par portion.</p>
  <label class="tf-lab" for="rpurl">Lien de la recette</label><input id="rpurl" inputmode="url" autocomplete="off" autocapitalize="none" placeholder="https://www.tiktok.com/@…" value="${esc(IMP.url)}">
  <label class="tf-lab" for="rptxt">${IMP.lu ? 'Description de la vidéo (tu peux la corriger)' : 'Ou colle le texte de la recette'}</label><textarea id="rptxt" rows="${IMP.lu ? 8 : 5}" placeholder="Ex. 200 g de poulet, 80 g de riz, 1 c. à s. de miel…" style="width:100%">${esc(IMP.txt)}</textarea>
  <label class="dr-file tf-impph ${IMP.ocr ? 'dis' : ''}">${svg(IC.cam, 18)} ${IMP.ocr ? esc(IMP.ocr) : 'Photo de la description'}<input type="file" id="rpocr" accept="image/*" multiple ${IMP.ocr ? 'disabled' : ''} aria-label="Lire une capture d’écran de la description"></label>
  <p class="mut tf-imphelp">Sur TikTok, ouvre la description en entier, fais une capture d’écran, puis choisis-la ici : l’app lit le texte toute seule.</p>
  ${IMP.msg ? `<p class="tf-impmsg" role="status">${esc(IMP.msg)}</p>` : ''}
  <button class="p big" data-rp="impgo" ${IMP.busy ? 'disabled' : ''} style="margin-top:12px">${IMP.busy ? 'Lecture de la recette…' : 'Récupérer la recette'}</button>`;
}
async function impGo() {
 IMP.url = ($('#rpurl')?.value || '').trim(); IMP.txt = ($('#rptxt')?.value || '').trim(); IMP.msg = '';
 if (!IMP.url && !IMP.txt) { IMP.msg = 'Colle un lien ou le texte de la recette.'; return sheetImp(); }
 let d = { texte: IMP.txt, ingredients: [], etapes: [] }, src = '';
 if (IMP.url) {
  if (!/^https?:\/\//i.test(IMP.url)) IMP.url = 'https://' + IMP.url;
  try { src = new URL(IMP.url).hostname.replace(/^www\.|^vm\.|^m\./, ''); } catch (e) { IMP.msg = 'Ce lien n’est pas valide.'; return sheetImp(); }
  IMP.busy = true; sheetImp();
  try { const j = await window.RI.fetch(IMP.url); IMP.lu = j.texte || ''; d = { ...j, texte: [j.texte, IMP.txt].filter(Boolean).join('\n') }; }
  catch (e) { IMP.busy = false; if (!IMP.txt) { IMP.msg = e.message === 'hors-ligne' || e.name === 'AbortError' ? (navigator.onLine ? 'La lecture du lien prend trop de temps (réseau faible). Réessaie, ou colle le texte de la recette ci-dessous.' : 'Pas de réseau : l’import par lien a besoin d’internet. Colle le texte de la recette ci-dessous, ou réessaie plus tard.') : e.message === 'site' ? 'Ce site n’est pas encore pris en charge. Copie le texte de la recette et colle-le ci-dessous.' : (e.message === 'connexion' ? 'Ta connexion a expiré : ferme et rouvre l’app, puis réessaie.' : /^bloque/.test(e.message) ? 'Ce site refuse la lecture automatique. Copie la liste des ingrédients et colle-la ci-dessous.' : 'Impossible de lire ce lien pour le moment. Copie la recette et colle-la ci-dessous.') + ` (code : ${String(e.message || 'inconnu').slice(0, 40)})`; return sheetImp(); } }
  IMP.busy = false;
 }
 const r = window.RI.parse(d, ING);
 if (!r.rows.length) {
  // on montre ce qu'on a lu : la personne voit la description et peut la compléter, sans copier-coller depuis TikTok
  if (IMP.lu && !IMP.txt) { IMP.txt = IMP.lu; IMP.url = ''; }
  IMP.msg = IMP.lu ? 'Voici la description de la vidéo, mais on n’y a pas trouvé de quantités. Ajoute-les dans le texte (ex. « 200 g de poulet ») ou prends en photo la description complète.' : d.texte || d.ingredients?.length ? 'On n’a pas trouvé de quantités d’ingrédients. Ajoute-les (ex. « 200 g de poulet ») ou prends en photo la description.' : 'La vidéo ne contient pas la recette en description. Prends en photo la liste des ingrédients ou écris-la ci-dessous.'; return sheetImp(); }
 for (const n in r.nut) if (!ING[n]) ING[n] = r.nut[n];
 NEW = { nom: r.titre || 'Recette importée', rows: [...r.rows, { n: '', g: '' }], et: r.et, src: src || 'le texte collé', nut: r.nut, nr: r.nr, inc: r.inc, por: r.portions };
 IMP = null; sheetNew(); $('#rpnom')?.focus();
}
/* Ligne « Ta portion » : valeurs pour la quantité saisie + quantité proposée si elle diffère */
function irq(r, v, pg, gv) {
 const gc = gCru(r), pgv = Math.round(r.c ? pg.g * cuisF(r.n) : pg.g);
 return `${gv ? `<span class="mut">Pour ${dec1(gv)} g${r.c ? ' cuit' : ''} :</span> <b>${vTxt(v, gc)}</b>` : '<span class="mut">Indique les grammes.</span>'}${Math.round(gv) !== pgv ? ` <button type="button" class="tf-irp" data-rp="iprop" data-i="${NEW.rows.indexOf(r)}" aria-label="Mettre la quantité proposée, ${pgv} grammes">Proposé : ${pgv} g${pg.l && !r.c ? ` (${esc(pg.l)})` : ''}</button>` : pg.l ? ` <span class="mut">· ${esc(pg.l)}</span>` : ''}`;
}
/* glucides et lipides de la portion (seulement si connus pour tous les ingrédients) */
const glTxt = ing => { let gl = 0, li = 0; for (const n in ing) { const v = v100(n); if (!v || v[2] == null) return ''; gl += v[2] * ing[n] / 100; li += v[3] * ing[n] / 100; } return Object.keys(ing).length ? ` · ${Math.round(gl)} g de glucides · ${Math.round(li)} g de lipides` : ''; };
function sheetNew() {
 const s = $('#rpm .sheet'); if (!s) return;
 const ing = ingNew();
 const d = mkPlat('x', NEW.nom || 'Mon plat', autoTags(ing), 0, ing);
 s.innerHTML = `<div class="mx-top"><div class="row"><h3 class="grow" id="rpmt" style="margin:0">${NEW.edit ? 'Modifier ma recette' : 'Créer mon plat'}</h3><button class="tf-x" data-rp="back" aria-label="Retour">${svg(IC.x)}</button></div></div>
  ${NEW.src ? `<p class="tf-impok">${NEW.nr?.length ? `${svg(IC.check, 16)} ` : ''}Recette ${/texte|photo/.test(NEW.src) ? 'lue' : `importée de ${esc(NEW.src.replace(/\.(com|fr|org|tv)$/, '').replace(/^./, c => c.toUpperCase()))}`}${NEW.por > 1 ? `, pour une portion sur ${NEW.por}` : ''}. Vérifie les quantités.${NEW.nr?.length ? `<br><span class="mut">À ajouter toi-même : ${esc(NEW.nr.join(', '))}</span>` : ''}</p>` : ''}
  ${!NEW.edit && !NEW.src && !NEW.nom && !NEW.rows.some(r => r.n) ? `<button type="button" class="tf-implnk" data-rp="imp">${svg(IC.share, 16)} Ou depuis un lien TikTok, Instagram, un site</button>` : ''}
  <label class="tf-lab" for="rpnom">Nom du plat</label><input id="rpnom" data-rpi="nom" value="${esc(NEW.nom)}" placeholder="Ex. Gratin de courgettes de mamie" autocomplete="off">
  <p class="tf-lab">Ingrédients pour une portion</p>
  ${NEW.nr?.length ? `<div class="tf-nrq"><span class="mut">Pas reconnus, touche pour chercher :</span> ${NEW.nr.map((x, k) => `<button type="button" class="tf-chip" data-rp="nrq" data-k="${k}">${esc(x)}</button>`).join('')}</div>` : ''}
  ${NEW.rows.map((r, i) => { if (!r.n) return ''; const f = cuisF(r.n), g = gCru(r); const inc = NEW.inc?.includes(r.n), v = inc ? null : v100(r.n), pg = propG(r.n), gv = +String(r.g).replace(',', '.') || 0; return `<div class="tf-ir"><div class="row"><span class="grow tf-irn">${esc(r.n)}${r.c && g ? `<small class="mut tf-ircru">≈ ${Math.round(g)} g cru</small>` : ''}</span><input data-rpi="g" data-i="${i}" inputmode="decimal" value="${esc(r.g)}" placeholder="g" aria-label="Grammes de ${esc(r.n)}${r.c ? ' (cuit)' : ' (cru)'}"><span class="tf-g">g</span><button class="tf-x" data-rp="rmrow" data-i="${i}" aria-label="Retirer ${esc(r.n)}">${svg(IC.x, 16)}</button></div>${v ? `<p class="tf-irv"><span class="mut">Pour 100 g${r.c ? ' cru' : ''} :</span> ${vTxt(v)}</p><p class="tf-irv tf-irq" data-i="${i}">${irq(r, v, pg, gv)}</p>` : inc ? '<p class="tf-irv mut">Aliment inconnu : ses kcal ne sont pas comptées.</p>' : ''}${f !== 1 ? `<div class="tf-cc" role="group" aria-label="Poids de ${esc(r.n)}"><button type="button" data-rp="crucuit" data-i="${i}" data-v="0" aria-pressed="${!r.c}">Pesé cru</button><button type="button" data-rp="crucuit" data-i="${i}" data-v="1" aria-pressed="${!!r.c}">Pesé cuit</button></div>` : ''}</div>`; }).join('')}
  <div class="tf-is"><label class="tf-lab" for="rpis">${NEW.rows.some(r => r.n) ? 'Ajouter un autre ingrédient' : 'Ajouter un ingrédient'}</label>
  <div class="tf-isw">${svg(IC.search, 18)}<input id="rpis" data-rpi="q" type="text" value="${esc(NEW.q || '')}" placeholder="Tape un ingrédient : poulet, riz, courgette…" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" role="combobox" aria-autocomplete="list" aria-controls="rpisl" aria-expanded="${NEW.q ? 'true' : 'false'}"></div>
  <ul id="rpisl" class="tf-isl" role="listbox" aria-label="Suggestions">${iSugHTML(NEW.q || '')}</ul></div>
  <div class="tf-calc" role="status"><b>${d.kcal} kcal</b> · <b>${d.p} g</b> de protéines la portion${glTxt(ing)}${d.kcal ? ` · ${d.tags.map(t => ({ viande: 'viande', poisson: 'poisson', vege: 'végétarien', vegan: 'vegan', diab: 'glucides maîtrisés', sg: 'sans gluten', pates: 'pâtes', leger: 'léger', prot: 'protéiné' })[t]).filter(Boolean).join(', ')}` : ''}</div>
  <p class="tf-lab">Étapes de la recette (facultatif)</p>
  <ol class="tf-nst">${(NEW.et || []).map((t, i) => `<li><span class="tf-nsn" aria-hidden="true">${i + 1}</span><textarea data-rpi="et" data-i="${i}" rows="2" maxlength="300" placeholder="Ex. Chauffer 3 min à feu moyen" aria-label="Étape ${i + 1}">${esc(t)}</textarea><button type="button" class="tf-x" data-rp="etdel" data-i="${i}" aria-label="Supprimer l’étape ${i + 1}">${svg(IC.x, 16)}</button></li>`).join('')}</ol>
  <button type="button" class="tf-implnk" data-rp="etadd">${svg(IC.plus, 16)} Ajouter une étape</button>
  <p class="tf-lab">Photo du plat (facultatif)</p>
  <div class="tf-nph">${jpg(NEW.ph) ? `<img src="${NEW.ph}" alt="Photo du plat"><button type="button" class="tf-implnk" data-rp="nphotox">Retirer la photo</button>` : `<button type="button" class="tf-chip" data-rp="nphoto">${svg(IC.cam, 16)} Ajouter une photo</button>`}<input type="file" id="rpnph" accept="image/*" hidden aria-label="Choisir la photo du plat"></div>
  ${MM()?.fn ? `<label class="tf-npub"><input type="checkbox" data-rp="npub" ${NEW.pub ? 'checked' : ''}><span>${NEW.live ? '<b>Mettre aussi à jour la version publique</b><small>Décoché, les autres gardent l’ancienne version. Ceux qui l’ont déjà ajoutée gardent la leur.</small>' : '<b>Partager cette recette avec les autres</b><small>Publique : tout le monde peut la voir (avec ta photo) et l’ajouter à ses plats. Tu verras combien l’ont ajoutée, et tu peux la retirer quand tu veux. Seul ton pseudo est montré, jamais ton prénom.</small>'}</span></label>
  ${NEW.pub ? `<label class="tf-lab" for="rpps">Ton pseudo public (3 à 20 caractères)</label><input id="rpps" data-rpi="pseudo" value="${esc(NEW.pseudo ?? pseudoGet())}" maxlength="20" placeholder="Ex. ChefLéa" autocomplete="off">` : ''}` : ''}
  <p class="tf-manque">Pour enregistrer : donne un nom au plat et ajoute au moins un ingrédient.</p><button class="p big" data-rp="savenew" ${NEW.nom.trim() && d.kcal ? '' : 'disabled'}>${NEW.edit ? 'Enregistrer les changements' : 'Enregistrer le plat'}</button>`;
}
document.addEventListener('input', e => {
 const i = e.target.closest('[data-rpi]'); if (!i || !NEW) return;
 const k = i.dataset.rpi;
 if (k === 'q') { NEW.q = i.value; offAsk(i.value); const l = $('#rpisl'); if (l) l.innerHTML = iSugHTML(i.value); i.setAttribute('aria-expanded', i.value.trim() ? 'true' : 'false'); return; }
 if (k === 'et') { (NEW.et ||= [])[+i.dataset.i] = i.value.slice(0, 300); return; }
 if (k === 'pseudo') { NEW.pseudo = i.value; return; }
 if (k === 'nom') NEW.nom = i.value.slice(0, 60); else NEW.rows[+i.dataset.i][k] = i.value;
 if (k === 'n') { sheetNew(); $(`#rpm [data-rpi=g][data-i="${i.dataset.i}"]`)?.focus(); return; }
 if (k === 'g') { const r = NEW.rows[+i.dataset.i], sm = i.closest('.tf-ir')?.querySelector('.tf-ircru'); if (r?.c && sm) sm.textContent = `≈ ${Math.round(gCru(r))} g cru`;
  const q = i.closest('.tf-ir')?.querySelector('.tf-irq'), v = r && !NEW.inc?.includes(r.n) && v100(r.n); if (q && v) q.innerHTML = irq(r, v, propG(r.n), +String(r.g).replace(',', '.') || 0); }
 const c = $('#rpm .tf-calc'), sv = $('#rpm [data-rp=savenew]'); if (!c) return;
 const ing = ingNew(); const d = mkPlat('x', '', [], 0, ing);
 c.innerHTML = `<b>${d.kcal} kcal</b> · <b>${d.p} g</b> de protéines la portion${glTxt(ing)}`; if (sv) sv.disabled = !(NEW.nom.trim() && d.kcal);
});
let lastFocus = null;
/* Partage de secours (navigateur intégré, ancien iPhone) : Messages, e-mail ou copie */
function shareSheet(t) {
 lastFocus = document.activeElement; const u = encodeURIComponent(t);
 document.body.insertAdjacentHTML('beforeend', `<div id="rpm" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rpmt">
  <div class="row" style="justify-content:space-between;align-items:center"><h3 id="rpmt" style="margin:0">Partager la liste</h3><button class="s" data-rp="close">Fermer</button></div>
  <p class="mut" style="margin:6px 0 0;font-size:var(--t-s)">Envoie-la à quelqu’un qui fait les courses. Les membres de ton foyer la voient déjà dans l’app, cochée en direct.</p>
  <div class="tf-shg"><a class="tf-shb" href="sms:&body=${u}">${svg(IC.msg || IC.share, 20)} Message</a><a class="tf-shb" href="https://wa.me/?text=${u}" target="_blank" rel="noopener">${svg(IC.msg || IC.share, 20)} WhatsApp</a><a class="tf-shb" href="mailto:?subject=${encodeURIComponent('Liste de courses')}&body=${u}">${svg(IC.mail || IC.share, 20)} E-mail</a><button class="tf-shb" data-rp="sharecopy">${svg(IC.copy || IC.check, 20)} Copier</button>${navigator.share ? `<button class="tf-shb" data-rp="sharemore">${svg(IC.share, 20)} Autres apps</button>` : ''}</div>
  <details class="tf-more"><summary>Voir le texte envoyé</summary><textarea id="rpsh" readonly rows="8" style="width:100%;margin:10px 0 0;font:inherit;font-size:var(--t-s);border-radius:12px;padding:10px;box-sizing:border-box">${esc(t)}</textarea></details></div></div>`);
 $('#rpm [data-rp=close]')?.focus();
}
function openPick() {
 FO = false; SEL = [...plan().d]; lastFocus = document.activeElement;
 document.body.insertAdjacentHTML('beforeend', `<div id="rpm" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rpmt"></div></div>`);
 sheet(); $('#rpm [data-rp=close]')?.focus();
}
/* ---------- Ajouter ou modifier un enfant ---------- */
let KID = null;
function openKid(id) {
 const k = id ? enfants().find(x => x.id === id) : null, y = new Date().getFullYear();
 KID = k ? { id, name: k.name, an: k.an, part: k.pchoix } : { id: null, name: '', an: y - 7, part: 0 };
 lastFocus = document.activeElement; $('#rpm')?.remove();
 document.body.insertAdjacentHTML('beforeend', `<div id="rpm" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rpmt"></div></div>`);
 kidSheet(); setTimeout(() => $('#rpkn')?.focus(), 60);
}
function kidSheet() {
 const s = $('#rpm .sheet'); if (!s || !KID) return;
 const y = new Date().getFullYear(), age = kidAge(KID.an), cons = kidPart(age), ans = Array.from({ length: 17 }, (_, i) => y - 1 - i);
 s.innerHTML = `<div class="mx-top"><div class="row"><button class="tf-x" data-rp="close" aria-label="Fermer">${svg(IC.x)}</button><h3 class="grow" id="rpmt" style="margin:0">${KID.id ? 'Modifier ' + esc(KID.name) : 'Ajouter un enfant'}</h3></div></div>
 <p style="margin:0 0 4px">Pour un enfant qui mange à la maison. <b>Pas de compte ni d’e-mail</b> : il compte seulement dans les plats et les courses.</p>
 <label class="tf-lab" for="rpkn">Son prénom</label><input id="rpkn" value="${esc(KID.name)}" maxlength="30" autocomplete="off" enterkeyhint="done">
 <label class="tf-lab" for="rpka">Son année de naissance</label><select id="rpka">${ans.map(a => `<option value="${a}" ${a === KID.an ? 'selected' : ''}>${a} (${y - a} an${y - a > 1 ? 's' : ''})</option>`).join('')}</select>
 <label class="tf-lab" for="rpkp">Combien mange cet enfant ?</label><select id="rpkp"><option value="0" ${KID.part ? '' : 'selected'}>Automatique : ${partTxt(cons)}</option>${KPARTS.map(([v, l]) => `<option value="${v}" ${KID.part === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
 <p class="mut" style="font-size:var(--t-s);margin:6px 0 12px">${KID.part ? 'Quantité choisie à la main.' : 'Automatique : la quantité suit son âge et augmente en grandissant.'} Aucune calorie, aucun poids, aucun journal. Ce que cet enfant aime ou pas se règle ensuite dans ton profil, « Goûts de chacun ».</p>
 <button class="p big" data-rp="kidsave">${KID.id ? 'Enregistrer' : 'Ajouter cet enfant'}</button>
 ${KID.id ? `<button class="mx-dell" data-rp="kiddel">Retirer ${esc(KID.name)} du foyer</button>` : ''}`;
}
function kidSave() {
 const nm = ($('#rpkn')?.value || '').trim().slice(0, 30), an = +($('#rpka')?.value) || KID.an; if (!nm) { MM()?.toast?.('Écris un prénom'); return $('#rpkn')?.focus(); }
 const id = KID.id || 'k' + Date.now().toString(36), o = { [`mxk.${id}.name`]: nm, [`mxk.${id}.an`]: an, [`mxk.${id}.part`]: KID.part || 0 };
 if (!KID.id) Object.assign(o, ajouteAuxSemaines(id));
 const edit = !!KID.id; MM()?.setMany?.(o); closePick(); MM()?.toast?.(edit ? 'Enregistré' : `${nm} fait partie du foyer : sa part compte dans les plats et la liste`); MM()?.rerender?.();
}
document.addEventListener('change', e => {
 const t = e.target; if (!KID || (t.id !== 'rpka' && t.id !== 'rpkp')) return;
 KID.name = $('#rpkn')?.value ?? KID.name; KID.an = +($('#rpka')?.value) || KID.an; KID.part = +($('#rpkp')?.value) || 0; kidSheet(); $('#' + t.id)?.focus();
});
/* ---------- Petit appétit : ajouts caloriques cochés dans la fiche d'un plat ----------
   mxbo.<lundi>.<profil>.<plat> = [clés] : comptés dans la part du journal et ajoutés à la liste (une fois par repas). */
const BOOST = [['huile', '1 c. à soupe d’huile d’olive', 'Huile d’olive', 10], ['fromage', '20 g de fromage râpé', 'Fromage râpé', 20], ['amandes', '1 poignée d’amandes (30 g)', 'Amandes', 30], ['creme', '2 c. à soupe de crème fraîche', 'Crème fraîche épaisse', 30], ['avocat', '½ avocat', 'Avocat', 75]];
const boostsOf = (pid, id, wk) => arr(S().mxbo?.[wk]?.[pid]?.[id]).filter(k => BOOST.some(b => b[0] === k));
const boostVal = ks => ks.reduce((a, k) => { const b = BOOST.find(x => x[0] === k), I = ING[b[2]] || [0, 0]; a.kcal += I[0] * b[3] / 100; a.p += I[1] * b[3] / 100; return a; }, { kcal: 0, p: 0 });
const boostOn = () => { const me = window.MX?.me?.(); return !!me && !!window.MX?.appetit?.() && ['gain', 'bulk', 'keep'].includes(window.MX?.goal?.()) ? me : null; };
function boostCard(d) {
 const me = boostOn(), pl = plan(); if (!me || !pl.who.includes(me)) return '';
 const pf = profils().find(x => x.id === me); if (!pf) return '';
 const ks = boostsOf(me, d.id, pl.wk), x = partOf(pf, d), base = Math.round(d.kcal * x), v = boostVal(ks);
 return `<div class="card tf-boost"><h4 class="tf-lab" style="margin-top:0">Plus d’énergie, même assiette</h4><p class="mut" style="margin:0 0 6px;font-size:var(--t-s)">Coche ce que tu ajoutes à ta part.</p>
 ${BOOST.map(([k, l, n, g]) => { const on = ks.includes(k), kc = Math.round((ING[n]?.[0] || 0) * g / 100); return `<button class="tf-bo ${on ? 'on' : ''}" data-rp="boost" data-k="${k}" aria-pressed="${on}"><i class="tf-bx" aria-hidden="true">${on ? svg(IC.check || '<path d="M5 12l5 5 9-10"/>', 14) : ''}</i><span class="grow">${l}</span><b>+${kc}</b></button>`; }).join('')}
 <p class="mut" style="margin:8px 0 0;font-size:var(--t-s)">Ta part : ${base + Math.round(v.kcal)} kcal${ks.length ? ` avec les ajouts (+${Math.round(v.kcal)}). Ils sont dans ta liste de courses.` : '.'}</p></div>`;
}
function closePick() { PF = null; MN = null; GS = null; NR = null; KID = null; ADD = null; VF = ''; CRS = null; const m = $('#rpm:not(.tf-pg)'); if (m && REC?.from === 'view' && window.ANIM?.shrink?.(recSrc(REC.id), m.querySelector('.sheet'), () => m.remove())) {} else m?.remove(); SEL = null; NEW = null; IMP = null; REC = null; TRI = null; TRIX = []; lastFocus?.focus?.(); }

async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { return false; } }
function setPlan(ch) { const pl = plan(), r = S().mxmp?.[pl.wk] || {}; save(pl.wk, { d: pl.d, c: r.c || pl.c, l: r.l || pl.l, k: pl.k, j: r.j || pl.j, who: pl.who, g: r.g, ...ch }); }

document.addEventListener('click', async e => {
 const b = e.target.closest('[data-rp]'); if (!b) { if (e.target.id === 'rpm') closePick(); else if (e.target.id === 'rpf') ficheFerme(); return; }
 const a = b.dataset.rp, m = MM();
 if (a === 'shwk') return shareWeek();
 if (a === 'pick') openPick();
 else if (a === 'addplat') { ADD = $('#rpm') ? 'pick' : 'view'; if (!$('#rpm')) openPick(); NEW = null; IMP = null; sheetAdd(); $('#rpm [data-rp=new]')?.focus(); }
 else if (a === 'addx') { if (ADD === 'pick') { ADD = null; sheet(); $('#rpm [data-rp=addplat]')?.focus(); } else closePick(); }
 else if (a === 'etape') { const v = +b.dataset.v, pl = plan(); if (!v || !pl.d.length) { openPick(); return; } if (v === 3 && pl.d.every(id => pl.k.includes(id))) return; m?.setMany?.({ [`mxet.${pl.wk}`]: v }); }
 else if (a === 'close') closePick();
 else if (a === 'kidnew') openKid();
 else if (a === 'kidedit') openKid(b.dataset.id);
 else if (a === 'kidsave') kidSave();
 else if (a === 'kiddel') { const k = enfants().find(x => x.id === KID?.id); if (!k) return; const raw = S().mxk?.[k.id]; MM()?.setMany?.({ [`mxk.${k.id}`]: undefined }); closePick(); MM()?.rerender?.(); MM()?.toast?.(`${k.name} retiré`, { label: 'Annuler', fn: () => MM()?.setMany?.({ [`mxk.${k.id}`]: raw }) }); }
 else if (a === 'boost') { const me = boostOn(), id = REC?.id, pl = plan(); if (!me || !id) return; const ks = boostsOf(me, id, pl.wk), k = b.dataset.k, n = ks.includes(k) ? ks.filter(x => x !== k) : [...ks, k]; MM()?.setMany?.({ [`mxbo.${pl.wk}.${me}.${id}`]: n }); recette(); $(`#rpm [data-rp=boost][data-k="${k}"]`)?.focus(); }
 else if (a === 'crs') openCrs();
 else if (a === 'crsj') { CRS.j = +b.dataset.v; CRS.a = ancre(CRS.j); crsSheet(); $(`#rpm [data-rp=crsj][data-v="${CRS.j}"]`)?.focus(); }
 else if (a === 'crsn') { CRS.n = +b.dataset.v; crsSheet(); $(`#rpm [data-rp=crsn][data-v="${CRS.n}"]`)?.focus(); }
 else if (a === 'crsa') { CRS.a = b.dataset.v; crsSheet(); $(`#rpm [data-rp=crsa][data-v="${CRS.a}"]`)?.focus(); }
 else if (a === 'crsok') { const v = { j: CRS.j, n: CRS.n, a: CRS.a }, avant = S().mxcrs; m?.setMany?.({ 'mxcrs.j': v.j, 'mxcrs.n': v.n, 'mxcrs.a': v.a }); setWeek(''); closePick(); window.RG?.reminders?.(); m?.rerender?.(); m?.toast?.(`Courses ${rythme(crs())}`, { label: 'Annuler', fn: () => { m?.setMany?.({ 'mxcrs.j': avant?.j, 'mxcrs.n': avant?.n, 'mxcrs.a': avant?.a }); window.RG?.reminders?.(); m?.rerender?.(); } }); }
 else if (a === 'crsdel') { const avant = S().mxcrs; m?.setMany?.({ 'mxcrs.j': undefined, 'mxcrs.n': undefined, 'mxcrs.a': undefined }); setWeek(''); closePick(); window.RG?.reminders?.(); m?.rerender?.(); m?.toast?.('Une liste par semaine, comme avant', { label: 'Annuler', fn: () => { m?.setMany?.({ 'mxcrs.j': avant?.j, 'mxcrs.n': avant?.n, 'mxcrs.a': avant?.a }); m?.rerender?.(); } }); }
 else if (a === 'f') { F = b.dataset.v; sheet(); }
 else if (a === 'fo') { FO = !FO; sheet(); $('#rpm [data-rp=fo]')?.focus(); }
 else if (a === 'mom') { MOM = b.dataset.v; sheet(); }
 else if (a === 'top') { const v = b.dataset.v; if (v === 'mine') { F = 'mine'; MOM = ''; } else { MOM = v === 'tout' ? '' : v; if (F === 'mine') F = 'tout'; } sheet(); }
 else if (a === 'imp') { if (window.AB && !AB.gate('import')) return; if (!$('#rpm')) openPick(); IMP = { url: '', txt: '', msg: '' }; NEW = null; sheetImp(); $('#rpurl')?.focus(); }
 else if (a === 'impgo') impGo();
 else if (a === 'new') { ICAT = null; window.MX?.xtLoad?.(); OFFR = null; NEW = { nom: '', rows: [], q: '' }; sheetNew(); $('#rpnom')?.focus(); }
 else if (a === 'back' && NEW?.retour) NEW.retour();
 else if (a === 'back' && ADD && (NEW || IMP)) { NEW = null; IMP = null; sheetAdd(); }
 else if (a === 'back') { NEW = null; IMP = null; const r = REC?.id; REC = null; sheet(); if (r) $(`#rpm [data-rp=rec][data-id="${r}"]`)?.focus(); }
 else if (a === 'rec') openRec(b.dataset.id, $('#rpm') ? 'pick' : 'view');
 else if (a === 'rectog') { const id = REC.id; if (SEL.includes(id)) SEL = SEL.filter(x => x !== id); else if ((!window.AB || AB.gate('plats', SEL.length + 1))) SEL.push(id); else return; recette(); }
 else if (a === 'addrow') { sheetNew(); $('#rpis')?.focus(); }
 else if (a === 'ipick') iPick(+b.dataset.k);
 else if (a === 'nrq') { NEW.q = NEW.nr[+b.dataset.k] || ''; sheetNew(); const i = $('#rpis'); i?.focus(); }
 else if (a === 'crucuit') { const r = NEW.rows[+b.dataset.i]; if (!r) return; r.c = b.dataset.v === '1'; sheetNew(); $(`#rpm [data-rp=crucuit][data-i="${b.dataset.i}"][data-v="${b.dataset.v}"]`)?.focus(); }
 else if (a === 'iprop') { const i = +b.dataset.i, r = NEW.rows[i]; if (!r) return; const pg = propG(r.n); r.g = String(Math.round(r.c ? pg.g * cuisF(r.n) : pg.g)); sheetNew(); const inp = $(`#rpm [data-rpi=g][data-i="${i}"]`); inp?.focus(); inp?.select?.(); }
 else if (a === 'rmrow') { NEW.rows.splice(+b.dataset.i, 1); sheetNew(); $('#rpis')?.focus(); }
 else if (a === 'etadd') { if (NEW) { (NEW.et ||= []).push(''); sheetNew(); const t = document.querySelectorAll('#rpm [data-rpi=et]'); t[t.length - 1]?.focus(); } }
 else if (a === 'etdel') { if (NEW) { NEW.et.splice(+b.dataset.i, 1); sheetNew(); } }
 else if (a === 'nphoto') $('#rpnph')?.click();
 else if (a === 'nphotox') { if (NEW) { NEW.ph = ''; sheetNew(); } }
 else if (a === 'npub') { if (NEW) { NEW.pub = b.checked; sheetNew(); } }
 else if (a === 'comm') openComm();
 else if (a === 'pfedit') pfEdit();
 else if (a === 'monprofil') openMonProfil();
 else if (a === 'pfmoi') monProfil(PF?.root);
 else if (a === 'pfview') pfView(b.dataset.u);
 else if (a === 'pfiche') ficheOuvre(b.dataset.id);
 else if (a === 'pfx') ficheFerme();
 else if (a === 'pfrec') ficheSignale();
 else if (a === 'pfsuit') pfSuit();
 else if (a === 'pfok') pfRepond(b.dataset.u, true);
 else if (a === 'pfnon') pfRepond(b.dataset.u, false, !!b.dataset.a);
 else if (a === 'pfblk') pfBlock();
 else if (a === 'ptab') { PF.tab = b.dataset.v; sheetProf(); }
 else if (a === 'scopy') sCopy(b.dataset.id, b.dataset.p);
 else if (a === 'dec') (MM()?.go ? MM().go('decouvrir') : openDec());
 else if (a === 'motx') { try { localStorage.setItem(motCle(), '1'); } catch (e) {} b.closest('.tf-mot')?.remove(); }
 else if (a === 'motrec') { RT.tab = 'rec'; RT.f = 'livre'; m?.go?.('repas'); setTimeout(() => document.querySelector('#app [data-rg=nvr]')?.click(), 250); }
 else if (a === 'motsea') m?.go?.('muscu');
 else if (a === 'dtab') { DEC.tab = b.dataset.v; DEC.fl = {}; loadDec(); }
 else if (a === 'dtri') { DEC.tri = b.dataset.v; loadDec(); }
 else if (a === 'dplat') decVersRepas(b.dataset.id);
 else if (a === 'dplats') decVersRepas();
 else if (a === 'dmusc') { if (MM()?.go) MM().go('muscu'); window.MU?.ouvrirMuscles?.(b.dataset.v.split(' ')); }
 else if (a === 'dfo') { DEC.fo = !DEC.fo; sheetDec(); }
 else if (a === 'dsui') decSui(b.dataset.u);
 else if (a === 'crep2') { const c = DEC?.L?.find(z => z.id === b.dataset.id); if (c) cReport(c.id, 'inapproprie').then(() => { DEC.L = DEC.L.filter(z => z.id !== c.id); sheetDec(); }); }
 else if (a === 'dfl') { DEC.fl[b.dataset.v] = !DEC.fl[b.dataset.v]; sheetDec(); }
 else if (a === 'dmus') { DEC.fl.mus = DEC.fl.mus === b.dataset.v ? '' : b.dataset.v; sheetDec(); }
 else if (a === 'pfsave') pfSave();
 else if (a === 'pfrep') pfReport();
 else if (a === 'pfback') { if (PF?.mode === 'edit' && PF.existe) return monProfil(PF.root); PF = null; if (DEC) sheetDec(); else { sheetComm(); if (!COMM.L) loadComm(); } }
 else if (a === 'cq') { COMM.tri = b.dataset.v; loadComm(); }
 else if (a === 'cper') { const v = b.dataset.v; if (v === 'new') COMM.tri = 'new'; else { COMM.tri = 'top'; COMM.per = v; } loadComm(); }
 else if (a === 'cadd') cAdd(b.dataset.id);
 else if (a === 'crep') { COMM.rep = COMM.rep === b.dataset.id ? null : b.dataset.id; sheetComm(); }
 else if (a === 'crepm') cReport(b.dataset.id, b.dataset.v);
 else if (a === 'cret') cRetire(b.dataset.id);
 else if (a === 'savenew' && NEW.edit) { const ing = ingNew(true), id = NEW.edit, old = S().mxpl?.[id], N = NEW; if (!old || !peutModifier(byId('u' + id))) return;
  const pick = k => { const o = {}; for (const n in ing) if (N[k]?.[n]) o[n] = N[k][n]; return Object.keys(o).length ? o : undefined; }, et = (N.et || []).map(t => String(t).trim()).filter(Boolean);
  if (N.pub && !pseudoSave(N.pseudo ?? pseudoGet()) && !pseudoGet()) { N.pub = false; m?.toast?.('Pas partagé : choisis un pseudo de 3 caractères ou plus'); }
  m?.setMany?.({ [`mxpl.${id}`]: JSON.parse(JSON.stringify({ ...old, nom: N.nom.trim(), ing, et: et.length ? et : undefined, ph: N.ph || undefined, nut: pick('nut'), mac: pick('mac') })) });
  pubAfter(id, N, old.pub); const back = N.retour; NEW = null; setTimeout(back, 30); m?.toast?.(old.pub && !N.pub && !N.vu ? 'Recette modifiée ; la version publique n’a pas changé' : 'Recette modifiée'); }
 else if (a === 'savenew') { const ing = ingNew(true);
  const id = Date.now().toString(36), nut = {}, mac = {}; for (const n in ing) { if (NEW.nut?.[n]) nut[n] = NEW.nut[n]; if (NEW.mac?.[n]) mac[n] = NEW.mac[n]; } m?.setMany?.({ [`mxpl.${id}`]: JSON.parse(JSON.stringify({ nom: NEW.nom.trim(), par: m?.uid?.() || undefined, ing, et: (NEW.et || []).map(t => String(t).trim()).filter(Boolean).length ? NEW.et.map(t => String(t).trim()).filter(Boolean) : undefined, src: NEW.src || undefined, ph: NEW.ph || undefined, nut: Object.keys(nut).length ? nut : undefined, mac: Object.keys(mac).length ? mac : undefined })) }); if (NEW.pub && !pseudoSave(NEW.pseudo ?? pseudoGet()) && !pseudoGet()) { NEW.pub = false; MM()?.toast?.('Plat enregistré, pas partagé : choisis un pseudo de 3 caractères ou plus'); } pubAfter(id, NEW); const slot = NEW.slot; NEW = null; if (slot) { /* créée depuis un repas du planning : elle y prend sa place */ GS = slot; slotSet('u' + id); return; } if (ADD === 'livre') { /* créée depuis Recettes : on revient au livre, pas au choix de la semaine */ closePick(); RT.f = 'livre'; RT.q = ''; setTimeout(() => m?.rerender?.(), 30); m?.toast?.('Recette enregistrée dans ton livre'); return; } ADD = null; F = 'mine'; QS = ''; MOM = ''; SEL.push('u' + id); setTimeout(sheet, 30); m?.toast?.('Plat enregistré'); }
 else if (a === 'delpl') { const id = b.dataset.id, was = S().mxpl?.[id]; m?.setMany?.({ [`mxpl.${id}`]: undefined }); SEL = SEL.filter(x => x !== 'u' + id); setTimeout(sheet, 30); m?.toast?.('Plat supprimé', was ? { label: 'Annuler', fn: () => { m?.setMany?.({ [`mxpl.${id}`]: was }); setTimeout(sheet, 30); } } : undefined); }
 else if (a === 'tog') { let id = b.dataset.id; const bs = baseOf(id); if (byId(bs)?.vf && SEL.some(x => baseOf(x) === bs)) { SEL = SEL.filter(x => baseOf(x) !== bs); sheet(); $(`#rpm [data-rp=tog][data-id="${bs}"]`)?.focus(); return; } if (id === bs && byId(bs)?.vf) id = vDefaut(byId(bs), plan().who).id; if (SEL.includes(id)) SEL = SEL.filter(x => x !== id); else if ((!window.AB || AB.gate('plats', SEL.length + 1))) SEL.push(id); else return; sheet(); $(`#rpm [data-id="${id}"]`)?.focus(); }
 else if (a === 'unsel') { const id = b.dataset.id, d = byId(id), was = plan().d.slice(); setPlan({ d: was.filter(x => x !== id) }); m?.toast?.(`${d?.nom || 'Plat'} retiré`, { label: 'Annuler', fn: () => setPlan({ d: was }) }); }
 else if (a === 'ok') { setPlan({ d: SEL }); closePick(); m?.toast?.('Semaine prête : ta liste de courses est à jour'); }
 else if (a === 'c') setPlan({ c: b.dataset.v });
 else if (a === 'l') setPlan({ l: b.dataset.v });
 else if (a === 'jfix') { if (b.dataset.v === 'choix' && window.AB && !AB.gate('platjour')) return; setPlan({ j: b.dataset.v === 'fixe' ? 'fixe' : 'choix' }); }
 else if (a === 'ptog') { const wk = plan().wk, L = petitsSem(wk), id = b.dataset.id, on = L.includes(id); m?.setMany?.({ [`mxpx.${wk}`]: on ? L.filter(x => x !== id) : [...L, id] }); if (!on) m?.toast?.(`Ajouté à la semaine : ${petitById(id)?.nom}`); if (REC) recette(); setTimeout(() => $(`[data-rp=ptog][data-id="${id}"]`)?.focus(), 60); }
 else if (a === 'wk') { setWeek(b.dataset.v); m?.rerender?.(); setTimeout(() => { const x = $(`[data-rp=wk][data-v="${b.dataset.v}"]`); x?.focus(); x?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' }); }, 60); }
 else if (a === 'pxt') { PXT = b.dataset.v; m?.rerender?.(); }
 else if (a === 'pxs') { PXS = b.dataset.v; m?.rerender?.(); setTimeout(() => $(`[data-rp=pxs][data-v="${PXS}"]`)?.focus(), 60); }
 else if (a === 'pxadd') { const me = window.MX?.me?.(), pr = S().mxp?.[me]?.[PXT]; PXF = PXF ? null : { nom: '', kcal: '', p: '', st: PXS !== 'tout' ? PXS : pr === 'sale' ? 'sale' : 'sucre' }; m?.rerender?.(); setTimeout(() => (PXF ? $('#pxf-nom') : $('[data-rp=pxadd]'))?.focus(), 60); }
 else if (a === 'pxst') { if (!PXF) return; PXF.st = b.dataset.v; document.querySelectorAll('[data-rp=pxst]').forEach(x => { const on = x.dataset.v === PXF.st; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); }
 else if (a === 'pxcancel') { PXF = null; m?.rerender?.(); setTimeout(() => $('[data-rp=pxadd]')?.focus(), 60); }
 else if (a === 'pxsave') { const f = PXF, num = v => Math.max(0, Math.round(+String(v).replace(',', '.') || 0)); if (!f?.nom.trim() || !num(f.kcal)) return;
  const id = 'u' + Date.now().toString(36), wk = plan().wk; PXF = null;
  m?.setMany?.({ [`mxpxu.${id}`]: { nom: f.nom.trim(), kcal: Math.min(num(f.kcal), 3000), p: Math.min(num(f.p), 300), st: f.st, t: PXT, u: Date.now() }, [`mxpx.${wk}`]: [...petitsSem(wk), id] });
  m?.toast?.(`Ajouté et choisi pour la semaine : ${f.nom.trim()}`); setTimeout(() => $(`[data-rp=ptog][data-id="${id}"]`)?.focus(), 60); }
 else if (a === 'pxdel') { const id = b.dataset.id, was = S().mxpxu?.[id], wk = plan().wk, L = petitsSem(wk); m?.setMany?.({ [`mxpxu.${id}`]: undefined, [`mxpx.${wk}`]: L.filter(x => x !== id) });
  m?.toast?.('Supprimé', was ? { label: 'Annuler', fn: () => m?.setMany?.({ [`mxpxu.${id}`]: was, [`mxpx.${wk}`]: L }) } : undefined); }
 else if (a === 'cuit') cuisiner(b.dataset.id);
 else if (a === 'fini') ranger();
 else if (a === 'depsave') depSave(document.getElementById('rpdep')?.value);
 else if (a === 'habk') { const k = b.dataset.k; if (HAB) HAB.on[k] = b.checked; const y = window.scrollY; m?.rerender?.(); window.scrollTo(0, y); setTimeout(() => $(`[data-rp=habk][data-k="${k}"]`)?.focus(), 30); }
 else if (a === 'habok') habOk();
 else if (a === 'qui') { RT.tab = 'plan'; FOLD.add('reg'); m?.go?.('repas'); setTimeout(() => { const d = $('details.tf-more'); if (d) d.open = true; const r = $('[data-fold=reg]'); if (r) { r.open = true; r.scrollIntoView({ block: 'start' }); r.querySelector('[data-rp=who]')?.focus({ preventScroll: true }); } }, 80); }
 else if (a === 'habpas') { const key = periode(weekKey()).key; m?.setMany?.({ [`mxhab.${key}`]: 2 }); m?.rerender?.(); m?.toast?.('D’accord, pas cette fois', { label: 'Annuler', fn: () => { m?.setMany?.({ [`mxhab.${key}`]: undefined }); m?.rerender?.(); } }); }
 else if (a === 'habvoir') { m?.setMany?.({ [`mxhab.${periode(weekKey()).key}`]: undefined }); m?.rerender?.(); setTimeout(() => $('.tf-hab [data-rp=habk]')?.focus(), 60); }
 else if (a === 'habno') { const k = b.dataset.k; m?.setMany?.({ [`mxhno.${k}`]: 1 }); m?.rerender?.(); m?.toast?.(`On ne te propose plus : ${b.dataset.n}`, { label: 'Annuler', fn: () => { m?.setMany?.({ [`mxhno.${k}`]: undefined }); m?.rerender?.(); } }); }
 else if (a === 'tri') openTri();
 else if (a === 'trilater') { m?.setMany?.({ 'mxtri.later': 1 }); m?.rerender?.(); m?.toast?.('D’accord. Un rappel reste en haut de ta liste pour le faire plus tard.'); }
 else if (a === 'trik') { const k = b.dataset.k; TRI?.has(k) ? TRI.delete(k) : TRI?.add(k); triRedraw(`#rpm [data-rp=trik][data-k="${k}"]`); }
 else if (a === 'triall') { const Z = triItems().filter(x => triZone(x) === b.dataset.z), all = Z.every(x => TRI?.has(x.k)); Z.forEach(x => all ? TRI.delete(x.k) : TRI.add(x.k)); triRedraw(`#rpm [data-rp=triall][data-z="${b.dataset.z}"]`); }
 else if (a === 'triok') triOk();
 else if (a === 'trixadd') triAdd();
 else if (a === 'trixdel') { TRIX.splice(+b.dataset.i, 1); triRedraw('#rptri'); }
 else if (a === 'cv') { CV = b.dataset.v; document.getElementById('tfhave')?.remove(); m?.rerender?.(); scrollTo(0, 0); }
 else if (a === 'zf') { ZF = b.dataset.v; m?.rerender?.(); }
 else if (a === 'addst') addStock();
 else if (a === 'unst') { const k = b.dataset.k, was = stock()[k]; m?.setMany?.({ [`mxst.${k}`]: undefined }); if (was) m?.toast?.(`Retiré : ${was.n}`, { label: 'Annuler', fn: () => m?.setMany?.({ [`mxst.${k}`]: was }) }); }
 else if (a === 'zone') { const k = b.dataset.k; ZEDIT = ZEDIT === k ? null : k; m?.rerender?.(); setTimeout(() => $(`[data-rp=${ZEDIT ? 'zset' : 'zone'}][data-k="${k}"]${ZEDIT ? '.on' : ''}`)?.focus(), 60); }
 else if (a === 'zset') { const k = b.dataset.k, x = stock()[k], z = b.dataset.v; ZEDIT = null; if (!x) return m?.rerender?.(); const was = x.z || 'placard'; if (z === was) { m?.rerender?.(); } else { if (detOf(x.n).z) m?.setMany?.({ [`mxld.${slug(x.n)}.z`]: undefined }); m?.setMany?.({ [`mxst.${k}.z`]: z }); m?.rerender?.(); m?.toast?.(`${x.n} : rangé ${({ frigo: 'au frigo', congel: 'au congélo', placard: 'au placard', boissons: 'avec les boissons', hygiene: 'avec l’hygiène et maison' })[z]}`, { label: 'Annuler', fn: () => m?.setMany?.({ [`mxst.${k}.z`]: was }) }); } setTimeout(() => $(`[data-rp=zone][data-k="${k}"]`)?.focus(), 60); }
 else if (a === 'nogo') { const p = profils().find(x => x.id === b.dataset.id); if (!p) return; const t = b.dataset.v, n = p.nogo.includes(t) ? p.nogo.filter(x => x !== t) : [...p.nogo, t]; m?.setMany?.({ [`${pkey(p)}.nogo`]: n }); }
 else if (a === 'addgout') addGout(b.dataset.id, b.dataset.k);
 else if (a === 'rmgout') { const p = profils().find(x => x.id === b.dataset.id); if (!p) return; const l = p[b.dataset.k].filter((_, i) => i !== +b.dataset.i); m?.setMany?.({ [`${pkey(p)}.${b.dataset.k}`]: l }); }
 else if (a === 'rand') { if (window.AB && !AB.gate('plats', SEL.length + 1)) return; const who = plan().who, L = allPlats().filter(d => courant(d) && (b.dataset.v !== 'mine' || d.mine) && !SEL.some(x => baseOf(x) === d.id)).map(d => vDefaut(d, who)).filter(d => !refus(d, who).length);
  if (!L.length) return m?.toast?.(b.dataset.v === 'mine' ? 'Tous tes plats sont déjà choisis' : 'Plus aucun plat qui plaise à tout le monde');
  const pool = L.flatMap(d => fans(d, who).length ? [d, d, d] : [d]), d = pool[Math.floor(Math.random() * pool.length)];
  SEL.push(d.id); sheet(); m?.toast?.(`Ajouté : ${d.nom}${d.vf ? ' (viande au choix)' : ''}`); $(`#rpm [data-id="${d.id}"]`)?.scrollIntoView?.({ block: 'center' }); }
 else if (a === 'who') { const pl = plan(), id = b.dataset.id, w = pl.who.includes(id) ? pl.who.filter(x => x !== id) : [...pl.who, id]; if (!w.length) return m?.toast?.('Garde au moins une personne'); setPlan({ who: w }); }
 else if (a === 'go-courses') m?.go?.('courses');
 else if (a === 'go-placard') { CV = 'placard'; m?.go?.('courses'); }
 else if (a === 'idees') { RT.tab = 'rec'; RT.f = 'stock'; RT.e = ''; RT.q = ''; RT.n = 40; m?.go?.('repas'); window.scrollTo?.({ top: 0 }); }
 else if (a === 'det') ouvrirDet(b.dataset.k);
 else if (a === 'detx') fermerDet();
 else if (a === 'dz') { if (DET) { DET.z = b.dataset.v; DET.zt = true; b.parentNode.querySelectorAll('button').forEach(y => { y.classList.toggle('on', y === b); y.setAttribute('aria-pressed', y === b); }); } }
 else if (a === 'urg') { if (DET) { DET.u = !DET.u; b.classList.toggle('on', DET.u); b.setAttribute('aria-pressed', DET.u); } }
 else if (a === 'detok') garderDet();
 else if (a === 'stnom') ouvrirSt(b.dataset.k);
 else if (a === 'stok') garderSt();
 else if (a === 'vue') { try { localStorage.setItem('tf_liste', enListe() ? 't' : 'l'); } catch {} m?.rerender?.(); }
 else if (a === 'cookplan') { if (window.AB && !AB.gate('cuisson')) return; const pl = plan(); window.UX?.cook?.(pl.d.filter(x => !pl.k.includes(x))); }
 else if (a === 'modif') modifier(b.dataset.id);
 else if (a === 'cookone') { if (window.AB && !AB.gate('cuisson')) return; const id = REC?.id; if (id) { closePick(); window.UX?.cook?.([id]); } }
 else if (a === 'go-repas') { m?.go?.('repas'); openPick(); }
 else if (a === 'add') addItem();
 else if (a === 'addp') { const i = $('#rpadd'); if (i) i.value = ''; $('#rpaddp').innerHTML = ''; addItem(b.dataset.v); }
 else if (a === 'mic') micro(b.dataset.t);
 else if (a === 'delauto') { const k = b.dataset.k, wk = periode(weekKey()).key; m?.setMany?.({ [`mxlx.${wk}.${k}`]: 1 }); m?.toast?.(`Retiré de la liste : ${b.dataset.n}`, { label: 'Annuler', fn: () => m?.setMany?.({ [`mxlx.${wk}.${k}`]: undefined }) }); }
 else if (a === 'del') { const id = b.dataset.id, was = S().mxl?.[id]; m?.setMany?.({ [`mxl.${id}`]: undefined }); if (was) m?.toast?.(`Retiré de la liste : ${was.n}`, { label: 'Annuler', fn: () => m?.setMany?.({ [`mxl.${id}`]: was }) }); }
 else if (a === 'unadd') { m?.setMany?.({ [`mxl.${b.dataset.id}`]: undefined }); document.getElementById('tfhave')?.remove(); m?.toast?.('Retiré de la liste'); }
 else if (a === 'share') { const it = liste().items.filter(x => !x.ok); shareSheet(`🛒 Liste de courses${it.length ? ` (${it.length} article${it.length > 1 ? 's' : ''})` : ''}\n\n` + (texte(it) || 'Rien à acheter pour l’instant.') + '\n\nEnvoyée avec Toque & Forme'); }
 else if (a === 'sharemore') { const t = $('#rpsh')?.value || ''; try { await navigator.share({ title: 'Liste de courses', text: t }); } catch {} }
 else if (a === 'sharecopy') { const ta = $('#rpsh'); ta?.select(); let ok = await copy(ta?.value || ''); if (!ok) { try { ok = document.execCommand('copy'); } catch (e) {} } m?.toast?.(ok ? 'Liste copiée' : 'Sélectionne le texte et copie-le'); }
 else if (a === 'drive') { const d = drives()[+b.dataset.i]; if (!d) return; const [n, u] = d, pr = copy(texte(liste().items)); window.open(u, '_blank', 'noopener'); const ok = await pr; m?.toast?.(ok ? `Liste copiée, ouverture de ${n}` : `Ouverture de ${n}`); }
});
document.addEventListener('change', async e => {
 const rc = e.target.dataset?.rpc;
 if (rc === 'wksel') { setWeek(e.target.value); MM()?.rerender?.(); return; }
 if (rc === 'vf') { VF = e.target.value; sheet(); $('#rpm [data-rpc=vf]')?.focus(); return; }
 if (rc === 'ech') { const { id, n } = e.target.dataset, to = e.target.value; MM()?.setMany?.({ [`mxsw.${id}.${slug(n)}`]: to === n ? undefined : to }); recette(); $(`#rpm [data-rpc=ech][data-n="${CSS.escape(n)}"]`)?.focus(); return; }
 if (rc === 'vset') { const d = byId(e.target.dataset.id), v = variante(d, e.target.value); if (!v) return;
  if (MN) { MN.id = v.id; menuSheet(); $('#rpm [data-rpc=vset]')?.focus(); return; }
  if (REC?.from === 'slot') { REC.id = v.id; recette(); }
  else if (REC) { const old = REC.id; REC.id = v.id;
   if (SEL) SEL = SEL.map(x => x === old ? v.id : x);
   else { const pl = plan(); if (pl.d.includes(old)) { if (orgG() && old !== v.id) setG(Object.fromEntries(Object.entries(pl.g).map(([k, x]) => [k, x === old ? v.id : x])), `${v.nom} : la semaine est à jour`, pl.g); else if (!orgG()) setPlan({ d: pl.d.map(x => x === old ? v.id : x), k: pl.k.map(x => x === old ? v.id : x) }); } }
   recette(); }
  else { SEL = SEL.map(x => baseOf(x) === d.id ? v.id : x); sheet(); }
  $(`#rpm [data-rpc=vset][data-id="${d.id}"]`)?.focus(); return; }
 if (e.target.id === 'rpocr' && IMP) {
  const files = [...e.target.files || []]; if (!files.length) return;
  IMP.url = ($('#rpurl')?.value || '').trim(); IMP.txt = ($('#rptxt')?.value || '').trim(); IMP.msg = '';
  const step = t => { if (!IMP) return; IMP.ocr = t; const l = $('#rpm .tf-impph'); if (l?.firstChild) l.childNodes[l.childNodes.length - 2].textContent = ' ' + t; };
  IMP.ocr = 'Lecture de la photo…'; sheetImp();
  try { const t = await window.RI.ocr(files, step); if (!IMP) return; IMP.ocr = ''; if (!t) { IMP.msg = 'On n’a pas réussi à lire de texte sur cette photo. Essaie une capture plus nette.'; return sheetImp(); }
   IMP.txt = [IMP.txt, t].filter(Boolean).join('\n'); IMP.url = ''; IMP.lu = t; sheetImp(); return impGo(); }
  catch (er) { if (!IMP) return; IMP.ocr = ''; IMP.msg = 'Lecture de la photo impossible pour le moment. Vérifie ta connexion et réessaie.'; console.error(er); return sheetImp(); }
 }
 const b = e.target.closest('[data-rp=chk]'); if (!b) return;
 MM()?.setMany?.({ [`mxlc.${periode(weekKey()).key}.${b.dataset.k}`]: b.checked ? 1 : undefined });
});
document.addEventListener('input', e => { if (e.target.id === 'rpadd') addProps(); });
document.addEventListener('keydown', e => {
 if (e.target.id === 'rpis') { if (e.key === 'Enter') { e.preventDefault(); if (ISUG.length && NEW?.q?.trim()) iPick(0); return; } if (e.key === 'ArrowDown') { e.preventDefault(); $('#rpis-0')?.focus(); return; } if (e.key === 'Escape' && NEW?.q) { e.preventDefault(); e.stopPropagation(); NEW.q = ''; e.target.value = ''; $('#rpisl').innerHTML = ''; return; } }
 if (e.target.classList?.contains('tf-isug') && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); const k = +e.target.dataset.k + (e.key === 'ArrowDown' ? 1 : -1); (k < 0 ? $('#rpis') : $(`#rpis-${k}`))?.focus(); return; }
 if (e.key === 'Escape' && $('#rpm')) { const r = PF && $('#rpm.tf-pg [data-rp=pfback]'); if (r) r.click(); else closePick(); }
 if (e.key === 'Enter' && e.target.id === 'rpadd') addItem();
 if (e.key === 'Enter' && /^rpd[nqm]$/.test(e.target.id)) garderDet();
 if (e.key === 'Enter' && e.target.id === 'rpsn') { e.preventDefault(); garderSt(); }
 if (e.key === 'Enter' && e.target.id === 'rpst') addStock();
 if (e.key === 'Enter' && e.target.id === 'rptri') { e.preventDefault(); triAdd(); }
 if (e.key === 'Enter' && e.target.id?.startsWith('rpg-')) { const [, k, ...id] = e.target.id.split('-'); addGout(id.join('-'), k); }
});
function addGout(id, k) {
 const inp = document.getElementById(`rpg-${k}-${id}`), v = (inp?.value || '').trim().slice(0, 40), p = profils().find(x => x.id === id);
 if (!p || !v) return; if (p[k].some(x => nrm(x) === nrm(v))) { inp.value = ''; return; }
 MM()?.setMany?.({ [`${pkey(p)}.${k}`]: [...p[k], v] }); MM()?.toast?.(k === 'non' ? `${p.name} n’aime pas : ${v}` : `${p.name} adore : ${v}`);
 setTimeout(() => document.getElementById(`rpg-${k}-${id}`)?.focus(), 60);
}
/* Courses terminées : ce qui est coché part au placard, les coches sont remises à zéro */
function ranger() {
 const { pl, items } = liste(), st = stock(), o = {};
 items.filter(x => x.ok).forEach(x => {
  if (x.id) { o[`mxl.${x.id}`] = undefined;
   // articles ajoutés à la main : rangés au placard dans la bonne zone, comptés à l’unité
   { const k = slug(x.n), cur = st[k]; o[`mxst.${k}`] = { n: x.n, g: (cur?.g || 0) + (parseInt(x.q) > 0 && parseInt(x.q) < 50 ? parseInt(x.q) : 1), z: detOf(x.n).z || cur?.z || stockGuess(x.n), u: 1 }; }
   return; }
  const cur = st[x.k]; o[`mxst.${x.k}`] = { n: x.n, g: Math.round((cur?.g || 0) + x.g), z: detOf(x.n).z || cur?.z || zoneDef(x.r) };
 });
 items.filter(x => x.ok && detOf(x.n).u).forEach(x => { o[`mxld.${slug(x.n)}.u`] = undefined; });
 Object.assign(o, histoAdd(items.filter(x => x.ok && x.id).map(x => ({ n: x.n, q: x.q })), 'liste'));
 o[`mxlc.${periode(weekKey()).key}`] = undefined; MM()?.setMany?.(o); MM()?.toast?.('Rangé au placard');
}
/* ---------- Mes habituels ----------
   Chaque fin de courses (« Courses terminées », ou commande drive importée) garde les articles achetés en dehors des plats :
     mxhc.<date> = { s: 'liste' | 'drive', i: { <clé>: { n, q } } }     (les 8 dernières courses, les plus vieilles sont effacées)
   Après 2 courses, ce qui revient au moins 2 fois et dans au moins la moitié des courses est proposé en haut de la nouvelle liste,
   avec la quantité habituelle : on coche ce qu'on remet, on peut changer la quantité, ou ne plus proposer un produit.
     mxhab.<période> = 1 (remis) | 2 (pas cette fois)     mxhno.<clé> = 1 (ne plus proposer)
   Les ingrédients des plats n'y sont pas : ils arrivent déjà tout seuls sur la liste. */
const HMAX = 8;
function histoAdd(L, src) {
 L = (L || []).filter(x => x?.n && slug(x.n)); if (!L.length) return {};
 const d = ymd(new Date()), H = S().mxhc || {}, o = {}, cur = H[d]?.i || {};
 if (!H[d]) o[`mxhc.${d}.s`] = src;
 L.forEach(x => { const k = slug(x.n), q = String(x.q || '').trim().slice(0, 20); o[`mxhc.${d}.i.${k}`] = { n: String(x.n).slice(0, 60), q: q || cur[k]?.q || '' }; });
 Object.keys(H).filter(k => k !== d).sort().reverse().slice(HMAX - 1).forEach(k => { o[`mxhc.${k}`] = undefined; });
 return o;
}
function habituels() {
 const T = Object.entries(S().mxhc || {}).filter(([, t]) => t?.i && Object.keys(t.i).length).sort((a, b) => b[0] < a[0] ? -1 : 1).slice(0, 6);
 if (T.length < 2) return { trips: T.length, L: [] };
 const no = S().mxhno || {}, M = {};
 T.forEach(([d, t], ti) => Object.entries(t.i).forEach(([k, x]) => { if (!x?.n) return; const m = M[k] ||= { k, n: x.n, c: 0, qs: [], last: ti }; m.c++; m.qs.push(String(x.q || '')); }));
 const L = Object.values(M).filter(m => !no[m.k] && m.c >= 2 && m.c * 2 >= T.length).map(m => {
  const f = {}; m.qs.forEach(q => f[q] = (f[q] || 0) + 1); const q = m.qs.reduce((b, q) => (f[q] > f[b] || (f[q] === f[b] && !b && q)) ? q : b, m.qs[0]);
  return { k: m.k, n: m.n, q, c: m.c, t: T.length };
 }).sort((a, b) => b.c - a.c || a.n.localeCompare(b.n, 'fr'));
 return { trips: T.length, L };
}
document.addEventListener('input', e => { const k = e.target.dataset?.hq; if (k != null && HAB) HAB.q[k] = e.target.value; });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset?.hq != null) { e.preventDefault(); e.target.blur(); } });
let HAB = null; // choix en cours dans la carte : { key, on: { clé: bool }, q: { clé: texte } }
function habCarte(pr) {
 const { L } = habituels(), sur = new Set(Object.values(S().mxl || {}).filter(x => x?.n).map(x => slug(x.n)));
 const A = L.filter(x => !sur.has(x.k)); if (!A.length) return '';
 if (S().mxhab?.[pr.key]) return `<button class="tf-trir tf-habr" data-rp="habvoir">${svg(IC.cart, 18)}<span class="grow"><b>Mes habituels · ${A.length}</b><small>Ce que tu prends presque à chaque fois</small></span>›</button>`;
 if (HAB?.key !== pr.key) HAB = { key: pr.key, on: {}, q: {} };
 A.forEach(x => { if (!(x.k in HAB.on)) HAB.on[x.k] = !reste(x.n) || slug(reste(x.n).n) !== x.k; if (!(x.k in HAB.q)) HAB.q[x.k] = x.q; });
 const n = A.filter(x => HAB.on[x.k]).length;
 return `<div class="card tf-hab"><h3 style="margin:0">Tes habituels</h3><p class="mut" style="margin:4px 0 8px;font-size:var(--t-s)">Tu les prends presque à chaque fois. On les remet sur la liste ?</p>
 <ul class="tf-list tf-habl">${A.map(x => { const r = reste(x.n), on = HAB.on[x.k];
  return `<li class="${on ? '' : 'off'}"><label><input type="checkbox" data-rp="habk" data-k="${esc(x.k)}" ${on ? 'checked' : ''}><span>${esc(x.n)}<small class="mut">${x.c === x.t ? 'À chaque fois' : `${x.c} courses sur ${x.t}`}</small>${r && slug(r.n) === x.k ? `<small class="tf-have">Il en reste ${esc(r.q)} ${esc(ouLabel(r.z))}</small>` : ''}</span></label><input class="tf-habq" data-hq="${esc(x.k)}" value="${esc(HAB.q[x.k])}" placeholder="Qté" aria-label="Quantité de ${esc(x.n)}" autocomplete="off" enterkeyhint="done"><button class="tf-x" data-rp="habno" data-k="${esc(x.k)}" data-n="${esc(x.n)}" aria-label="Ne plus me proposer ${esc(x.n)}">${svg(IC.x, 16)}</button></li>`; }).join('')}</ul>
 <button class="p big" data-rp="habok" ${n ? '' : 'disabled'} style="margin:10px 0 0">${svg(IC.plus)} ${n ? `Remettre ${n} sur ma liste` : 'Rien à remettre'}</button><button class="tf-implnk" data-rp="habpas">Pas cette fois</button></div>`;
}
function habOk() {
 const pr = periode(weekKey()), { L } = habituels(), sur = new Set(Object.values(S().mxl || {}).filter(x => x?.n).map(x => slug(x.n)));
 const A = L.filter(x => !sur.has(x.k) && HAB?.on[x.k]), o = { [`mxhab.${pr.key}`]: 1 }, ids = []; let t = Date.now();
 A.forEach(x => { const id = 'a' + (t++).toString(36); o[`mxl.${id}`] = { n: x.n, q: String(HAB.q[x.k] ?? x.q).trim().slice(0, 20) }; ids.push(id); });
 MM()?.setMany?.(o); HAB = null; MM()?.rerender?.();
 MM()?.toast?.(ids.length ? `${ids.length} habituel${ids.length > 1 ? 's' : ''} remis sur ta liste` : 'C’est noté', ids.length ? { label: 'Annuler', fn: () => { MM()?.setMany?.({ [`mxhab.${pr.key}`]: undefined, ...Object.fromEntries(ids.map(id => [`mxl.${id}`, undefined])) }); MM()?.rerender?.(); } } : undefined);
}
/* J'ai cuisiné : les ingrédients du plat sortent du placard (ou on annule) */
function cuisiner(id) {
 const pl = plan(), st = stock(), on = pl.k.includes(id), need = besoin({ ...pl, k: [] }, id), o = {};
 for (const n in need) { const k = cle(st, n), cur = st[k]; const g = (cur?.g || 0) + (on ? need[n] : -need[n]);
  if (on) o[`mxst.${k}`] = { n: cur?.n || n, g: Math.round(g), z: cur?.z || zoneDef(ING[n][2]) }; else if (cur) o[`mxst.${k}`] = g > 0.5 ? { ...cur, g: Math.round(g) } : undefined; }
 o[`mxmp.${pl.wk}.k`] = on ? pl.k.filter(x => x !== id) : [...pl.k, id];
 MM()?.setMany?.(o); MM()?.toast?.(on ? 'Ingrédients remis au placard' : 'Bon appétit ! Ingrédients retirés du placard', { label: 'Annuler', fn: () => cuisiner(id) });
}
/* Fin du plan de cuisson : tous les plats cuisinés d'un coup (ingrédients retirés du placard, Annuler possible) */
function cuisinerTout(ids) {
 const pl = plan(), st = stock(), todo = (ids || pl.d).filter(id => pl.d.includes(id) && !pl.k.includes(id)), o = {}, g = {};
 if (!todo.length) return 0;
 todo.forEach(id => { const need = besoin({ ...pl, k: [] }, id); for (const n in need) g[n] = (g[n] || 0) + need[n]; });
 const avant = {};
 for (const n in g) { const k = cle(st, n), cur = st[k]; if (!cur) continue; avant[`mxst.${k}`] = cur; const r = (cur.g || 0) - g[n]; o[`mxst.${k}`] = r > 0.5 ? { ...cur, g: Math.round(r) } : undefined; }
 o[`mxmp.${pl.wk}.k`] = [...pl.k, ...todo];
 MM()?.setMany?.(o);
 MM()?.toast?.(`C’est noté : ${todo.length > 1 ? todo.length + ' plats cuisinés' : 'plat cuisiné'}, ingrédients retirés du placard. Bon appétit !`, { label: 'Annuler', fn: () => MM()?.setMany?.({ ...avant, [`mxmp.${pl.wk}.k`]: pl.k }) });
 return todo.length;
}
/* Ajout direct au placard : « 6 œufs », « riz 1 kg », « gel douche » */
function stockGuess(n) {
 const t = nrm0(n).replace(/[^a-z0-9]+/g, ' ').replace('sucre glace', 'sucre');
 if (/\b(surgel\w*|congel\w*|glaces?|sorbets?|batonnets? glaces?|frites?|potatoes|nuggets?|poelee|nems?|samoussas?|pizza surgel\w*)\b/.test(t)) return 'congel';
 const r = rayonDe(n); if (r !== 'Ajouts' && r !== 'Fruits et légumes') return zoneDef(r);
 const ing = Object.keys(ING).find(k => slug(k) === slug(n)) || Object.keys(ING).find(k => new RegExp('\\b' + nrm0(k).split(' ')[0] + '\\b').test(t) && nrm0(k).split(' ')[0].length > 3 && !/\b(coco|chocolat)\b/.test(t)); if (ing) return zoneDef(ING[ing][2]);
 return /\b(lait|yaourts?|skyr|fromages?|emmental|comte|mozzarella|ricotta|creme fraiche|creme (dessert|liquide|epaisse)|beurre|oeufs?|jambon|lardons?|saucisses?|poulet|dinde|boeuf|porc|veau|viande|hache|steaks?|poissons?|saumon|cabillaud|crevettes?|surimi|salades?|quiches?|cordons? bleus?|tofu|houmous|mousses? au chocolat|flans?|liegeois|panna cotta|tiramisu|pate (feuilletee|brisee|sablee|a pizza)|traiteur|frais|fraiche)\b/.test(t) && !/\b(uht|lait de coco|en poudre|longue conservation)\b/.test(t) ? 'frigo' : 'placard';
}
/* « riz 1 kg », « 6 œufs », « gel douche » -> { k, x: entrée du placard, z } (ajouté à ce qu'il y a déjà) */
function stOp(v, zc = '') {
 let n = v, g = 1, u = 1; v = v.replace(/(\d)\s*(?:kilos?(?![a-zà-ÿ])|kg)\s+(?:de\s+|d’|d')?/i, '$1 kg ').replace(/(\d)\s*litres?(?![a-zà-ÿ])\s+(?:de\s+|d’|d')?/i, '$1 l ').replace(/(\d)\s*grammes?(?![a-zà-ÿ])\s+(?:de\s+|d’|d')?/i, '$1 g ');
 const m1 = v.match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|l|cl|ml)?\s+(.+)$/i), m2 = v.match(/^(.+?)\s+(\d+(?:[.,]\d+)?)\s*(kg|g|l|cl|ml)?$/i), mm = m1 ? [m1[3], m1[1], m1[2]] : m2 ? [m2[1], m2[2], m2[3]] : null;
 if (mm) { n = mm[0]; const q = parseFloat(mm[1].replace(',', '.')), un = (mm[2] || '').toLowerCase(); if (un) { u = 0; g = q * ({ kg: 1000, l: 1000, cl: 10, ml: 1, g: 1 }[un]); } else g = q; }
 const ing = Object.keys(ING).find(k => slug(k) === slug(n)); if (ing && !u) n = ing; if (ing && u && ING[ing][3]) { n = ing; g = g * ING[ing][3]; u = 0; }
 const k = slug(n), cur = stock()[k]; n = n.charAt(0).toUpperCase() + n.slice(1);
 return { k, n, z: zc || cur?.z || stockGuess(n), x: { n: cur?.n || n.slice(0, 60), g: Math.round((cur?.g || 0) + g), z: zc || cur?.z || stockGuess(n), ...(u && !cur?.g ? { u: 1 } : cur?.u ? { u: 1 } : {}) } };
}
function addStock(txt, dicte) {
 const i = $('#rpst'), v = (txt ?? i?.value ?? '').trim(); if (!v) { MM()?.toast?.('Écris d’abord un produit'); return i?.focus(); }
 const zc = ZF !== 'tout' ? ZF : '', o = {}, avant = {}, ou = {};
 decoupe(v, !!dicte || (txt == null && i?.dataset.dicte === '1')).forEach(p => { const { k, n, z, x } = stOp(p.q ? `${p.q} ${p.n}` : p.n, zc); if (!(`mxst.${k}` in avant)) avant[`mxst.${k}`] = stock()[k]; o[`mxst.${k}`] = x; (ou[z] = ou[z] || []).push(n); });
 if (!Object.keys(o).length) return i?.focus();
 if (i && txt == null) { i.value = ''; delete i.dataset.dicte; }
 MM()?.setMany?.(o);
 const L = { frigo: 'au frigo', congel: 'au congélo', placard: 'au placard', boissons: 'avec les boissons', hygiene: 'avec l’hygiène et maison' };
 MM()?.toast?.(`Rangé ${Object.entries(ou).map(([z, ns]) => `${L[z] || ''} : ${ns.join(', ')}`).join(' ; ')}`, Object.keys(o).length > 1 ? { label: 'Annuler', fn: () => MM()?.setMany?.(avant) } : undefined);
 if (!VOX.on) setTimeout(() => document.getElementById('rpst')?.focus(), 60);
}
/* Ce qu'il reste à la maison pour un article (même nom, ou mot principal commun) */
const MOTS = t => nrm0(t).replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(w => w.length > 2 && !/^(les|des|aux|une|pour|avec|sans|bio)$/.test(w)).map(w => w.replace(/s$/, ''));
function reste(n) {
 const a = MOTS(n); if (!a.length) return null;
 const L = Object.values(stock()).filter(x => x?.n && x.g > 0).map(x => { const b = MOTS(x.n); return { x, sc: slug(x.n) === slug(n) ? 9 : a[0] === b[0] ? 2 : a.filter(w => b.includes(w)).length }; }).filter(o => o.sc > 0).sort((p, q) => q.sc - p.sc);
 const x = L[0]?.x; if (!x) return null;
 return { n: x.n, q: x.u ? `${Math.round(x.g)}` : ING[x.n] ? qty(x.n, x.g) : `${Math.round(x.g)} g`, z: (ZONES.find(([z]) => z === (x.z || 'placard')) || ZONES[2])[1] };
}
const ouLabel = z => z === 'Congélo' ? 'au congélo' : z === 'Frigo' ? 'au frigo' : z === 'Placard' ? 'au placard' : `en ${z.toLowerCase()}`;
function haveNote(r, id) {
 document.getElementById('tfhave')?.remove();
 const d = document.createElement('div'); d.id = 'tfhave'; d.setAttribute('role', 'status');
 d.innerHTML = `${svg(IC.box, 22)}<span class="grow"><b>Il t’en reste à la maison</b><small>${esc(r.n)} : ${esc(r.q)} ${esc(ouLabel(r.z))}</small></span><button class="s" data-rp="unadd" data-id="${esc(id)}">Ne pas l’acheter</button>`;
 document.body.appendChild(d); clearTimeout(haveNote.t); haveNote.t = setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 300); }, 6000);
}
/* Un ou plusieurs articles : « café, chips et sopalin », « 6 œufs », « lait 2 » */
const QTE = '(?:\\d+\\s?x\\s?)?\\d+(?:[.,]\\d+)?\\s*(?:(?:kg|kilos?|grammes?|grs?|g|litres?|l|cl|ml|x)(?![a-zà-ÿ]))?';
/* Dictée sans virgules (« chips couches mayonnaise ») : on coupe entre les mots, sauf quand ils vont ensemble
   (« pommes de terre », « jambon blanc », « sauce soja », « 6 œufs », « lait 2 », noms connus des aliments et du placard) */
const SC_LIEN = /^(de|d’|d'|à|a|au|aux|en|sans|pour|avec|façon|sur|qui)$/i, SC_ART = /^(des|du|un|une|les|le|la|l’|l')$/i;
const SC_NB = /^((\d+x)?\d+(?:[.,]\d+)?(kg|g|grs?|grammes?|kilos?|l|cl|ml)?|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|douze|quinze|vingt|trente|cinquante|cent|demi|demie)$/i, SC_UNI = /^(kg|g|gr|grs|grammes?|kilos?|l|litres?|cl|ml|x)$/i;
const SC_AVANT = /^(petits?|petites?|gros|grosses?|grands?|grandes?|mini|maxi|double|demi|vieux|vieille|jeunes?|paquets?|boîtes?|boites?|bouteilles?|packs?|sachets?|pots?|barquettes?|tranches?|filets?|bocal|bocaux|briques?|rouleaux?|sacs?|sauce|jus|gel|papier|liquide|pâte|pate|essuie|brosse|film|crème|creme|faux|saint|sainte|chou|choux|chewing|basses|after|red|nuoc|coton|mont|pont|escalope|tarte)$/i;
const SC_ADJ = /^(blanc|blanche|blancs|blanches|rouges?|verts?|vertes?|noirs?|noires?|jaunes?|frais|fraîche|fraiche|fraîches|râpée?s?|rapee?s?|hachée?s?|hachee?s?|complets?|complètes?|completes?|entiers?|entières?|écrémée?s?|ecreme|demi-écrémé|light|bio|surgelée?s?|surgelee?s?|nature|natures|salée?s?|sucrée?s?|doux|douces?|forts?|fortes?|grecs?|grecques?|moulue?s?|cuite?s?|crue?s?|secs?|sèches?|seche|toilette|vaisselle|basmati|thaï|thai|zéro|zero|bébé|bebe|maison|fumée?s?|cerises?|gazeuse|pétillante|minérale|plate|allégée?s?|allegee?s?|végétale?s?|vegetale?s?|demi-sel|cocotte|nouvelles?|douche|lavande|cola|tea|flakes|wc|lessive|tout|neuf|up|fin|fleur|tige|milanaise|tatin|linge|mam|gum|shave|bull|rit)$/i;
/* Mot qui qualifie le précédent (« légumes grillés », « poulet rôti ») : il reste avec lui, sauf « … rôti de porc » */
const SC_QUAL = /^(?!(?:cafés?|thés?|pâtés?|purées?|blés?|rosés?|comtés?|veloutés?|pavés?|sautés?|dragées?|gelées?)$)([a-zà-ÿ-]{3,}(é|ée|és|ées)|rôtie?s?|roti|farcie?s?|confite?s?|bleus?|vapeur|bourguignon|piquante?s?|croquante?s?|milanaise|provençale|italienne|bretonne)$/i;
const scQual = (b, suite) => SC_QUAL.test(b) && !/^(de$|d’|d')/i.test(suite || '');
const scN = w => nrm(w).replace(/[’']/g, '').replace(/(s|x)$/, '');
let SC_PAIRS = null;
function scPairs() {
 if (SC_PAIRS) return SC_PAIRS;
 SC_PAIRS = new Set(); const add = n => { const w = String(n || '').replace(/\(.*?\)/g, ' ').split(/[\s,]+/).filter(Boolean); for (let i = 0; i + 1 < w.length && i < 3; i++) SC_PAIRS.add(scN(w[i]) + ' ' + scN(w[i + 1])); };
 Object.keys(ING).forEach(add); (window.ALIM || []).forEach(a => add(a?.[0]));
 ['sucre glace', 'foie gras', 'café soluble', 'chocolat pâtissier', 'mille feuilles', 'riz cantonais', 'quiche lorraine', 'poulet basquaise', 'gâteau basque', 'lait ribot', 'farine T45', 'salade césar', 'lait corporel', 'lait démaquillant', 'litière chat', 'lait 1/2', '1/2 écrémé', 'crème solaire', 'glace à'].forEach(add);
 return SC_PAIRS;
}
function scinde(t) {
 const w = t.split(/\s+/).filter(Boolean); if (w.length < 2) return [t];
 const P = scPairs(), S0 = S(); [...Object.values(S0.mxl || {}), ...Object.values(S0.mxst || {})].forEach(x => { const m = String(x?.n || '').split(/\s+/); for (let i = 0; i + 1 < m.length; i++) P.add(scN(m[i]) + ' ' + scN(m[i + 1])); });
 const g = [[w[0]]];
 for (let i = 1; i < w.length; i++) {
  const a = w[i - 1], b = w[i], cur = g[g.length - 1];
  const colle = (SC_ART.test(a) && /^(à|a|de)$/i.test(cur[cur.length - 2] || '')) || SC_LIEN.test(a) || SC_LIEN.test(b) || /^[dl][’']/i.test(b) || (SC_ART.test(b) && /^(à|a)$/i.test(a)) || (SC_AVANT.test(a) && !(/^filets?$/i.test(a) && /^faux$/i.test(cur[cur.length - 2] || ''))) || (SC_NB.test(a) && !SC_ART.test(a)) || SC_UNI.test(b) || (/^\d/.test(b) && i === w.length - 1) || (/^\d/.test(b) && i === w.length - 2 && SC_UNI.test(w[i + 1])) || SC_ADJ.test(b) || scQual(b, w[i + 1]) || (SC_NB.test(b) && NB_NOM.test(' ' + (w[i + 1] || ''))) || P.has(scN(a) + ' ' + scN(b));
  if (cur.every(x => SC_ART.test(x) || SC_LIEN.test(x)) || SC_UNI.test(a) || (colle && !(SC_ART.test(b) && !/^(à|a)$/i.test(a)))) cur.push(b); else g.push([b]);
 }
 return g.map(x => x.join(' '));
}
/* Nombres écrits en toutes lettres par la dictée (« cinq steaks hachés » → « 5 steaks hachés »).
   « un/une » seuls restent des articles, et les noms de produits (quatre-quarts, quatre fromages) restent en lettres. */
const NB_VAL = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, vingts: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60 };
const NB_RE = (() => {
 const s = '[- ]', u = '(?:deux|trois|quatre|cinq|six|sept|huit|neuf)', ados = `(?:dix${s}(?:sept|huit|neuf)|onze|douze|treize|quatorze|quinze|seize|dix)`;
 const q80 = `quatre${s}vingts?(?:${s}(?:${ados}|une?|${u}))?`, s60 = `soixante(?:${s}(?:et${s})?onze|${s}${ados}|${s}et${s}une?|${s}(?:${u}|une?))?`;
 const diz = `(?:vingt|trente|quarante|cinquante)(?:${s}et${s}une?|${s}(?:${u}|une?))?`, moins = `(?:${q80}|${s60}|${diz}|${ados}|${u}|une?)`;
 const cent = `(?:(?:${u}${s})?cents?(?:${s}${moins})?|${moins})`;
 return new RegExp(`(?<![\\p{L}\\d’'-])(?:(?:${moins}${s})?mille(?:${s}${cent})?|${cent})(?![\\p{L}\\d-])`, 'giu');
})();
const NB_NOM = /^[\s-]+(quarts?|épices|fromages|saisons|baies|céréales|chocolats|poivres|feuilles?)(?!\p{L})/iu;
const NB_MES = /^\s+(kg|kilos?|g|grammes?|l|litres?|cl|ml)(?!\p{L})/iu;
const nbVal = t => t.toLowerCase().split(/[\s-]+/).reduce((v, w) => w === 'et' ? v : /^cents?$/.test(w) ? v - v % 1000 + (v % 1000 || 1) * 100 : w === 'mille' ? (v || 1) * 1000 : /^vingts?$/.test(w) && v % 100 === 4 ? v + 76 : v + NB_VAL[w], 0);
function nombres(v) {
 return String(v || '')
  .replace(NB_RE, (t, i, str) => {
   const apres = str.slice(i + t.length);
   if (NB_NOM.test(apres) || /^\s+up(?!\p{L})/iu.test(apres) || (/^neuf$/i.test(t) && !apres.trim() && /pain\s$/i.test(str.slice(0, i))) || (/^une?$/i.test(t) && !NB_MES.test(apres)) || (/^cents?$/i.test(t) && /pour\s$/i.test(str.slice(0, i)))) return t;
   return String(nbVal(t));
  })
  .replace(/(?<![\p{L}\d])(?:(\d+|une?)\s+)?demi[- ]douzaine(?:\s+(?:de\s+|d’|d'))?/giu, (t, n) => `${6 * (+n || 1)} `)
  .replace(/(?<![\p{L}\d])(\d+|une?)\s+douzaines?(?!\p{L})(?:\s+(?:de\s+|d’|d'))?/giu, (t, n) => `${12 * (+n || 1)} `)
  .replace(/(?<![\p{L}\d])(?:une?\s+)?demi[- ](?=(?:kilo|litre)s?(?!\p{L}))/giu, '0,5 ')
  .replace(/(?<![\p{L}\d,.])(\d+)\s+(kilos?|kg|litres?|l)\s+et\s+demie?(?![\p{L}-])/giu, '$1,5 $2');
}
/* « 1000GR », « 500 gr », « 1 kilo » s'écrivent « 1000 g », « 500 g », « 1 kg » */
const unite = q => q.replace(/(\d)\s*(?:kilos?|kg)$/i, '$1 kg').replace(/(\d)\s*(?:grammes?|grs?|g)$/i, '$1 g').replace(/(\d)\s*(?:litres?|l)$/i, '$1 l');
/* Fautes de frappe ou de dictée sur les aliments courants (« steack », « tomatte », « yahourt ») : une seule lettre
   d'écart, même initiale, mot d'au moins 6 lettres ; le reste (marques comprises) est laissé tel quel. */
const ORTHO = Object.fromEntries(('steack:steak steacks:steaks stek:steak steks:steaks biftek:bifteck bifteks:biftecks beefteak:bifteck entrecote:entrecôte poullet:poulet poulé:poulet jambont:jambon saumont:saumon ' +
 'cabillau:cabillaud crevete:crevette crevetes:crevettes yahourt:yaourt yahourts:yaourts yogourt:yaourt fromaje:fromage beure:beurre mozarella:mozzarella mozarela:mozzarella parmesant:parmesan ' +
 'tomatte:tomate tomattes:tomates carote:carotte carotes:carottes courgete:courgette courgetes:courgettes brocolie:brocoli brocolli:brocoli brocollis:brocolis oignion:oignon oignions:oignons ognon:oignon echalotte:échalote ' +
 'champingnon:champignon champingnons:champignons bananne:banane banannes:bananes avocas:avocat harricot:haricot harricots:haricots farrine:farine moutard:moutarde mayonaise:mayonnaise biscuis:biscuits cereale:céréale ' +
 'dentifrisse:dentifrice shampooin:shampoing').split(' ').map(x => x.split(':')));
const orthographe = n => n.replace(/\p{L}+/gu, w => { const bon = ORTHO[w.toLowerCase()]; return !bon ? w : w[0] === w[0].toUpperCase() ? bon.charAt(0).toUpperCase() + bon.slice(1) : bon; });
/* Dictée sans virgules : un mot qu'on ne reconnaît pas seul (« blonde », « lays », « rosso ») complète l'article d'avant. */
const recolle = g => g.reduce((L, m) => { if (L.length && !m.includes(' ') && rayonDe(m.replace(new RegExp(QTE, 'gi'), ' ').trim()) === 'Ajouts') L[L.length - 1] += ' ' + m; else L.push(m); return L; }, []);
/* Écrit au clavier : gardé tel quel, comme sur un papier ; seuls la virgule, le point-virgule, la ligne et « et » séparent deux articles.
   Dicté (`dicte`) : on découpe aussi sur « et », les pauses entre produits connus, et on corrige l'écriture. */
function decoupe(v, dicte = true) {
 const txt = dicte ? nombres(v).replace(/\s+virgules?\s+/gi, ',') : String(v || '');
 return txt.split(dicte ? /\s*(?:,(?!\d)|(?<!\d),|[;\n·•]|\s(?:et|puis|plus|aussi)\s|\+)\s*/i : /\s*(?:,(?!\d)|(?<!\d),|[;\n·•]|(?<!\bsel)\s+et\s+)\s*/i)
  .map(t => t.trim().replace(/^(?:et|puis|aussi)\s+/i, '')).flatMap(t => dicte ? recolle(scinde(t)) : [t])
  .map(t => t.trim().replace(/^(?:et|puis|aussi|des|du|de la|de l’|de l'|un|une)\s+/i, '').replace(/[.!?…]+$/, '').trim()).filter(t => t && /[a-zà-ÿœ]/i.test(t))
  .map(t => { let m = t.match(new RegExp(`^(.*?)\\s+(${QTE})$`, 'i')); if (m) return { n: m[1], q: m[2] };
   m = t.match(new RegExp(`^(${QTE})\\s+(?:de |d’|d')?(.+)$`, 'i')); if (m) return { n: m[2], q: m[1] };
   return { n: t, q: '' }; })
  .map(o => { const n = dicte ? orthographe(o.n) : o.n; return { n: n.charAt(0).toUpperCase() + n.slice(1, 60), q: unite(o.q).slice(0, 20) }; });
}
/* Propositions sous « Ajouter : café, chips… » pendant qu'on tape, même avec une faute */
function addProps() {
 const i = $('#rpadd'), box = $('#rpaddp'); if (!box) return; const v = (i?.value || '').trim();
 let L = []; if (v.length >= 3 && !/[,;+\n]| et /.test(v) && !/\d/.test(v)) { const c = window.MATCH?.corrige?.(v, () => icat().map(x => x.name), 'icat' + icat().length); L = iSearch(c || v).slice(0, 4).map(x => x.name).filter(n => nrm0(n) !== nrm0(v)); }
 box.innerHTML = L.map(n => `<button data-rp="addp" data-v="${esc(n)}">${svg(IC.plus, 14)} ${esc(n)}</button>`).join('');
}
function addItem(txt, dicte) {
 const i = $('#rpadd'), v = (txt ?? i?.value ?? '').trim(); if (!v) { MM()?.toast?.('Écris d’abord un produit'); return i?.focus(); }
 const L = decoupe(v, !!dicte || (txt == null && i?.dataset.dicte === '1')); if (!L.length) return i?.focus();
 if (i && txt == null) { i.value = ''; delete i.dataset.dicte; }
 poser(L);
 // on redessine tout de suite (sinon rien n'apparaît tant que le champ est actif), puis on rend le champ
 if (!VOX.on) { MM()?.rerender?.(true); $('#rpadd')?.focus(); }
}
/* Met les articles sur la liste, sans doublon, avec « Annuler » */
function poser(L, dire) {
 const deja = new Set(Object.values(S().mxl || {}).filter(x => x?.n).map(x => slug(x.n))), o = {}, ids = [], vus = [];
 let t = Date.now();
 for (const x of L) { const k = slug(x.n); if (deja.has(k)) { vus.push(x.n); continue; } deja.add(k); const id = 'a' + (t++).toString(36); o[`mxl.${id}`] = x; ids.push([id, x]); }
 if (ids.length) MM()?.setMany?.(o);
 if (dire || ids.length > 1 || vus.length) MM()?.toast?.(`${ids.length ? `${ids.length} article${ids.length > 1 ? 's' : ''} ajouté${ids.length > 1 ? 's' : ''} : ${ids.map(([, x]) => x.n).join(', ')}` : ''}${vus.length ? `${ids.length ? '. ' : ''}Déjà sur la liste : ${vus.join(', ')}` : ''}`,
  ids.length ? { label: 'Annuler', fn: () => MM()?.setMany?.(Object.fromEntries(ids.map(([id]) => [`mxl.${id}`, undefined]))) } : undefined);
 const h = ids.map(([id, x]) => [id, reste(x.n)]).find(([, r]) => r); if (h && ids.length === 1) haveNote(h[1], h[0]);
}
/* Une ligne d'une liste photographiée : un article par ligne (ou séparés par « , », « ; », « + », « et »), jamais coupé au milieu d'un nom.
   La quantité est prise au début ou à la fin : « 2 kg », « x6 », « 6x1,5 L », « 4 tranches ». */
const LU_U = '(?:kg|kilos?|grammes?|grs?|g|litres?|l|cl|ml|x|paquets?|tranches?|bo[iî]tes?|bouteilles?|packs?|sachets?|pots?)(?![a-zà-ÿ])';
const LU_Q = `(?:x\\s?\\d+|(?:\\d+\\s?x\\s?)?\\d+(?:[.,]\\d+)?(?:\\s?${LU_U})?)`;
function lireListe(l) {
 return String(l || '').split(/\s*(?:;|\+|,(?!\d)|(?<!\d),|\s(?:et|puis)\s)\s*/i).map(t => {
  t = t.trim().replace(/^(?:et|puis|aussi|des|du|de la|de l’|de l'|un|une|le|la|les)\s+/i, '').replace(/^(?:de l’|de l')/i, '').replace(/[.!?…]+$/, '').trim();
  let q = '', m = t.match(new RegExp(`^(.*?[a-zà-ÿœ].*?)\\s*(?:\\(\\s*(${LU_Q})\\s*\\)|\\s(${LU_Q}))$`, 'i'));
  if (m) { t = m[1]; q = m[2] || m[3]; }
  else if ((m = t.match(new RegExp(`^(${LU_Q})\\s+(?:de\\s+|d’|d')?(.*[a-zà-ÿœ].*)$`, 'i')))) { q = m[1]; t = m[2]; }
  return { n: t.charAt(0).toUpperCase() + t.slice(1, 60), q: q.slice(0, 20) };
 }).filter(x => /[a-zà-ÿœ]/i.test(x.n));
}
/* Dictée vocale : Web Speech API (Safari, Chrome). Sinon, micro du clavier. */
const VOX = { on: false, r: null, txt: '', inp: '#rpadd', tip: '#rpaddtip', btn: '[data-rp=mic]:not([data-t])', add: t => addItem(t, true) };
const voxTip = t => { const e = $(VOX.tip); if (e) e.textContent = t; };
const voxUI = () => { const b = $(VOX.btn); if (b) { b.classList.toggle('on', VOX.on); b.setAttribute('aria-pressed', VOX.on); b.setAttribute('aria-label', VOX.on ? 'Arrêter la dictée' : 'Dicter des articles'); } };
/* La dictée reste ouverte entre les articles : chaque pause ajoute ce qui vient d'être dit, puis on réécoute,
   jusqu'à « Terminer ». On relance une écoute courte à chaque fois (le mode continu de Safari n'est pas fiable). */
const VOX_PAUSE = 1600, VOX_SILENCE = 45000;
function clavierDictee(msg) {
 voxFin(); const i = $(VOX.inp); i?.focus(); if (i) i.dataset.dicte = '1'; // micro du clavier : même découpage que la dictée
 voxTip(msg || 'Touche le micro du clavier (en bas) et dis tes articles, séparés par « et ».');
}
/* Barre « J'écoute… Terminer », posée sur la page pour survivre aux mises à jour de la liste */
function voxBarre(vu) {
 let d = document.getElementById('tfdict');
 if (!VOX.on) return d?.remove();
 if (!d) {
  d = document.createElement('div'); d.id = 'tfdict';
  d.innerHTML = `<i aria-hidden="true"></i><span class="grow" role="status"><b>J’écoute…</b><small></small></span><button class="p" type="button">Terminer</button>`;
  d.querySelector('button').onclick = voxStop; document.body.appendChild(d);
 }
 if (vu !== undefined) d.querySelector('small').textContent = vu || 'Dis un article, fais une pause, puis le suivant.';
}
function voxFin(msg) {
 clearTimeout(VOX.t); const r = VOX.r; VOX.on = false; VOX.r = null; VOX.reste = ''; try { r?.abort?.(); } catch {}
 voxUI(); voxBarre(); if (msg !== undefined) voxTip(msg);
}
/* « Terminer » : on garde ce qui est en train d'être dit, puis on coupe */
function voxStop() {
 if (!VOX.on) return;
 VOX.stop = true; const r = VOX.r; clearTimeout(VOX.t);
 if (!r) return voxFin('');
 try { r.stop(); } catch {}
 VOX.t = setTimeout(() => voxRecu(r), 1500); // certains iPhone ne signalent pas la fin
}
/* Fin d'une écoute : ajouter ce qui a été entendu, puis continuer ou couper */
function voxRecu(r) {
 if (!VOX.on || VOX.r !== r) return;
 VOX.r = null; clearTimeout(VOX.t);
 const i = $(VOX.inp);
 let t = nombres([VOX.reste, VOX.txt].filter(Boolean).join(' ')).trim(); VOX.txt = ''; VOX.reste = '';
 if (t && !VOX.stop && /^[\d\s.,]+$/.test(t)) { VOX.reste = t; t = ''; } // « 5 … steaks » : on attend le produit
 if (t) {
  VOX.last = Date.now(); VOX.vides = 0;
  const L = decoupe(t, true).map(x => (x.q ? x.q + ' ' : '') + x.n);
  if (i) i.value = '';
  VOX.add(t); window.FB?.go?.('set');
  if (L.length) voxBarre(`Ajouté : ${L.join(', ')}`);
 } else VOX.vides = Date.now() - VOX.debut < 300 ? VOX.vides + 1 : 0;
 if (VOX.stop || !$(VOX.inp)) return voxFin('');
 if (/not-allowed|service-not-allowed|audio-capture/.test(VOX.err)) {
  if (VOX.fois > 1) return voxFin('La dictée s’est coupée : touche le micro pour continuer.');
  return clavierDictee(VOX.err === 'audio-capture' ? 'Micro introuvable. Utilise le micro du clavier.' : 'Dictée bloquée ici : touche le micro du clavier (en bas), ou autorise le micro dans Réglages > Safari.');
 }
 if ((VOX.err && !/no-speech|aborted/.test(VOX.err)) || VOX.vides >= 3) return voxFin('La dictée n’a pas marché. Réessaie, ou utilise le micro du clavier.');
 if (Date.now() - VOX.last > VOX_SILENCE) return voxFin('Micro coupé après un moment sans rien entendre. Touche-le pour reprendre.');
 VOX.t = setTimeout(voxEcoute, 250);
}
function voxEcoute() {
 if (!VOX.on) return;
 const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
 let r; try { r = new SR(); } catch { return clavierDictee(); }
 VOX.r = r; VOX.txt = ''; VOX.err = ''; VOX.fois++; VOX.debut = Date.now();
 r.lang = 'fr-FR'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
 r.onresult = e => {
  if (VOX.r !== r) return;
  let f = '', tmp = ''; for (const x of e.results) (x.isFinal ? (f += ' ' + x[0].transcript) : (tmp += ' ' + x[0].transcript));
  VOX.txt = (f + tmp).trim(); VOX.last = Date.now(); const i = $(VOX.inp); if (i) i.value = nombres(VOX.txt);
  clearTimeout(VOX.t); if (!VOX.stop) VOX.t = setTimeout(() => { try { r.stop(); } catch {} VOX.t = setTimeout(() => voxRecu(r), 1500); }, VOX_PAUSE);
 };
 r.onerror = e => { if (VOX.r === r) VOX.err = e.error || 'x'; };
 r.onend = () => voxRecu(r);
 try { r.start(); } catch { if (VOX.fois > 1) return voxFin('La dictée s’est coupée : touche le micro pour continuer.'); return clavierDictee(); }
}
function micro(t) {
 if (VOX.on) return voxStop();
 Object.assign(VOX, t === 'tri' ? { inp: '#rptri', tip: '#rptritip', btn: '[data-rp=mic][data-t=tri]', add: triAdd } : t === 'st' ? { inp: '#rpst', tip: '#rpsttip', btn: '[data-rp=mic][data-t=st]', add: x => addStock(x, true) } : { inp: '#rpadd', tip: '#rpaddtip', btn: '[data-rp=mic]:not([data-t])', add: x => addItem(x, true) });
 if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) return clavierDictee();
 document.activeElement?.blur?.();
 Object.assign(VOX, { on: true, stop: false, fois: 0, vides: 0, reste: '', last: Date.now() });
 voxBarre(''); voxUI(); voxTip('');
 voxEcoute();
}
/* L'appli passe en arrière-plan : on ne laisse pas le micro ouvert */
document.addEventListener('visibilitychange', () => { if (document.hidden && VOX.on) voxStop(); });
document.addEventListener('click', e => { if (VOX.on && e.target.closest?.('nav, [data-rp=cv]')) voxStop(); }, true);


/* ---------- Journée type du coach : petit-déjeuner, midi, collation, soir pour tenir kcal et protéines ---------- */
/* Grammes pour UNE portion standard. t = 'pdj' | 'col', st = 'sucre' | 'sale' */
const PETITS = [
 ['porridge', 'pdj', 'sucre', 'Porridge avoine, lait et banane', { 'Flocons d’avoine': 60, 'Lait demi-écrémé': 250, 'Banane': 120 }],
 ['skyrgr', 'pdj', 'sucre', 'Skyr, granola et fruits rouges', { 'Skyr': 200, 'Granola': 40, 'Fruits rouges (surgelés)': 100 }],
 ['pancakes', 'pdj', 'sucre', 'Pancakes protéinés : œufs, avoine et banane', { 'Œufs': 120, 'Flocons d’avoine': 50, 'Banane': 120, 'Lait demi-écrémé': 50 }],
 ['fbpomme', 'pdj', 'sucre', 'Fromage blanc, pomme, amandes et miel', { 'Fromage blanc 0 %': 250, 'Pomme': 150, 'Amandes': 15, 'Miel': 10 }],
 ['tartcac', 'pdj', 'sucre', 'Tartines beurre de cacahuète, banane et un verre de lait', { 'Pain complet': 70, 'Beurre de cacahuète': 20, 'Banane': 120, 'Lait demi-écrémé': 200 }],
 ['porrveg', 'pdj', 'sucre', 'Porridge à la boisson d’avoine, pomme et amandes', { 'Flocons d’avoine': 60, 'Boisson végétale avoine': 250, 'Pomme': 150, 'Amandes': 15 }],
 ['oeufav', 'pdj', 'sale', 'Œufs brouillés, pain complet et avocat', { 'Œufs': 120, 'Pain complet': 60, 'Avocat': 75 }],
 ['tartjam', 'pdj', 'sale', 'Tartines complètes, jambon, fromage frais et tomate', { 'Pain complet': 70, 'Jambon blanc': 60, 'Fromage frais léger': 30, 'Tomates': 100 }],
 ['omelette', 'pdj', 'sale', 'Omelette de 3 œufs, emmental et pain complet', { 'Œufs': 180, 'Emmental': 20, 'Pain complet': 50 }],
 ['tartsau', 'pdj', 'sale', 'Tartines de saumon fumé et fromage frais', { 'Pain complet': 70, 'Saumon fumé': 50, 'Fromage frais léger': 30 }],
 ['wrapdinde', 'pdj', 'sale', 'Wrap œuf, dinde et fromage frais', { 'Tortillas de blé': 60, 'Œufs': 60, 'Blanc de dinde (tranches)': 40, 'Fromage frais léger': 20 }],
 ['tarthou', 'pdj', 'sale', 'Tartines houmous, œufs durs et tomate', { 'Pain complet': 70, 'Houmous': 40, 'Œufs': 120, 'Tomates': 100 }],
 ['skyrpom', 'col', 'sucre', 'Skyr et une pomme', { 'Skyr': 150, 'Pomme': 150 }],
 ['whey', 'col', 'sucre', 'Shaker de whey et lait', { 'Whey (protéine de lait)': 30, 'Lait demi-écrémé': 250 }],
 ['fbcomp', 'col', 'sucre', 'Fromage blanc et compote', { 'Fromage blanc 0 %': 200, 'Compote sans sucres ajoutés': 100 }],
 ['grecmiel', 'col', 'sucre', 'Yaourt grec et miel', { 'Yaourt grec 0 %': 150, 'Miel': 10 }],
 ['bcac', 'col', 'sucre', 'Tartine au beurre de cacahuète', { 'Pain complet': 40, 'Beurre de cacahuète': 15 }],
 ['banam', 'col', 'sucre', 'Une banane et une poignée d’amandes', { 'Banane': 120, 'Amandes': 20 }],
 ['choco', 'col', 'sucre', 'Deux carrés de chocolat noir et une pomme', { 'Chocolat noir 70 %': 20, 'Pomme': 150 }],
 ['oeufsdurs', 'col', 'sale', 'Deux œufs durs et tomates cerises', { 'Œufs': 120, 'Tomates': 100 }],
 ['jamgal', 'col', 'sale', 'Jambon blanc et galettes de riz', { 'Jambon blanc': 60, 'Galettes de riz': 16 }],
 ['houmous', 'col', 'sale', 'Houmous et bâtonnets de carottes', { 'Houmous': 50, 'Carottes': 120 }],
 ['thonpain', 'col', 'sale', 'Thon et pain complet', { 'Thon au naturel': 80, 'Pain complet': 40 }],
 ['emmpain', 'col', 'sale', 'Emmental et une tranche de pain complet', { 'Emmental': 30, 'Pain complet': 40 }],
 ['cottage', 'col', 'sale', 'Cottage cheese et concombre', { 'Cottage cheese': 150, 'Concombre': 150 }],
 ['edamame', 'col', 'sale', 'Edamame au sel', { 'Edamame (surgelés)': 150 }],
 ['dindeconc', 'col', 'sale', 'Tranches de dinde et concombre', { 'Blanc de dinde (tranches)': 60, 'Concombre': 150 }],
 /* 2026-12-15 : plus d'idées de collations */
 ['skyrbcac', 'col', 'sucre', 'Skyr, banane et beurre de cacahuète', { 'Skyr': 150, 'Banane': 120, 'Beurre de cacahuète': 10 }],
 ['overnight', 'col', 'sucre', 'Overnight oats au skyr', { 'Flocons d’avoine': 40, 'Skyr': 100, 'Lait demi-écrémé': 100 }],
 ['galcho', 'col', 'sucre', 'Galettes de riz et chocolat noir', { 'Galettes de riz': 16, 'Chocolat noir 70 %': 10 }],
 ['fbrouge', 'col', 'sucre', 'Fromage blanc et fruits rouges', { 'Fromage blanc 0 %': 200, 'Fruits rouges (surgelés)': 100 }],
 ['pombcac', 'col', 'sucre', 'Pomme et beurre de cacahuète', { 'Pomme': 150, 'Beurre de cacahuète': 15 }],
 ['dattesnoix', 'col', 'sucre', 'Dattes et noix', { 'Dattes': 30, 'Noix': 15 }],
 ['barre', 'col', 'sucre', 'Une barre protéinée', { 'Barre protéinée': 60 }],
 ['smoothie', 'col', 'sucre', 'Smoothie banane, lait et whey', { 'Banane': 120, 'Lait demi-écrémé': 200, 'Whey (protéine de lait)': 20 }],
 ['grecgran', 'col', 'sucre', 'Yaourt grec et granola', { 'Yaourt grec 0 %': 150, 'Granola': 30 }],
 ['clemam', 'col', 'sucre', 'Deux clémentines et des amandes', { 'Clémentines': 120, 'Amandes': 15 }],
 ['wrapthon', 'col', 'sale', 'Mini wrap thon et fromage frais', { 'Tortillas de blé': 60, 'Thon au naturel': 60, 'Fromage frais léger': 20 }],
 ['pchgril', 'col', 'sale', 'Pois chiches grillés au four', { 'Pois chiches (conserve)': 120, 'Huile d’olive': 5 }],
 ['mozztom', 'col', 'sale', 'Mozzarella light et tomates cerises', { 'Mozzarella light': 60, 'Tomates': 150 }],
 ['galsau', 'col', 'sale', 'Galettes de riz, saumon fumé et fromage frais', { 'Galettes de riz': 16, 'Saumon fumé': 40, 'Fromage frais léger': 20 }],
 ['emmnoix', 'col', 'sale', 'Emmental et noix', { 'Emmental': 20, 'Noix': 15 }],
 ['poulcorn', 'col', 'sale', 'Blanc de poulet froid et cornichons', { 'Blanc de poulet': 100, 'Cornichons': 30 }],
 ['oeufhou', 'col', 'sale', 'Œuf dur et houmous', { 'Œufs': 60, 'Houmous': 30 }],
 ['roules', 'col', 'sale', 'Roulés de jambon au fromage frais et cornichons', { 'Jambon blanc': 60, 'Fromage frais léger': 20, 'Cornichons': 30 }],
 /* 2026-12-19 : végétal et glucides maîtrisés */
 ['chiapud', 'pdj', 'sucre', 'Pudding de chia au lait de soja et fruits rouges', { 'Graines de chia': 30, 'Lait de soja sans sucre': 200, 'Fruits rouges (surgelés)': 100, 'Amandes': 10 }],
 ['yaosoja', 'pdj', 'sucre', 'Yaourts au soja, flocons d’avoine et pomme', { 'Yaourt au soja nature': 250, 'Flocons d’avoine': 30, 'Pomme': 150 }],
 ['tarttofu', 'pdj', 'sale', 'Tartines complètes houmous, tofu fumé et tomate', { 'Pain complet': 60, 'Houmous': 30, 'Tofu fumé': 80, 'Tomates': 100 }],
 ['tofubr', 'pdj', 'sale', 'Tofu brouillé aux épinards et pain complet', { 'Tofu ferme': 150, 'Épinards': 80, 'Pain complet': 40, 'Huile d’olive': 5 }],
 ['yaosojac', 'col', 'sucre', 'Yaourt au soja et fruits rouges', { 'Yaourt au soja nature': 125, 'Fruits rouges (surgelés)': 80 }],
 ['amnoix', 'col', 'sucre', 'Une poignée d’amandes et de noix', { 'Amandes': 15, 'Noix': 10 }],
 ['sgtartcac', 'pdj', 'sucre', 'Tartines sans gluten, beurre de cacahuète et banane', { 'Pain sans gluten': 60, 'Beurre de cacahuète': 15, 'Banane': 100, 'Lait de soja sans sucre': 200 }],
 ['sgtartoeuf', 'pdj', 'sale', 'Tartines sans gluten, œufs et avocat', { 'Pain sans gluten': 60, 'Œufs': 120, 'Avocat': 60 }],
 ['sgcrepes', 'pdj', 'sucre', 'Crêpes de sarrasin, skyr et fruits rouges', { 'Farine de sarrasin': 40, 'Œufs': 60, 'Skyr': 120, 'Fruits rouges (surgelés)': 80 }],
 ['tofucub', 'col', 'sale', 'Dés de tofu fumé et tomates cerises', { 'Tofu fumé': 80, 'Tomates': 100 }],
 ['porrsoja', 'pdj', 'sucre', 'Porridge au lait de soja, beurre de cacahuète et banane', { 'Flocons d’avoine': 50, 'Lait de soja sans sucre': 250, 'Beurre de cacahuète': 15, 'Banane': 100 }],
 ['skyrnoix', 'pdj', 'sucre', 'Skyr, noix et fruits rouges', { 'Skyr': 200, 'Noix': 15, 'Fruits rouges (surgelés)': 100 }],
 ['oeufsepin', 'pdj', 'sale', 'Œufs au plat, épinards et une tranche de pain complet', { 'Œufs': 120, 'Épinards': 100, 'Pain complet': 35 }],
 ['chiacol', 'col', 'sucre', 'Petit pudding de chia au lait de soja', { 'Graines de chia': 15, 'Lait de soja sans sucre': 120 }],
 ['houmchou', 'col', 'sale', 'Houmous et concombre', { 'Houmous': 40, 'Concombre': 150 }]
].map(([id, t, st, nom, ing]) => { const n = Object.keys(ing).map(nrm), tags = [];
 if (n.some(x => /jambon|dinde|poulet|boeuf|bacon|porc/.test(x))) tags.push('viande'); if (n.some(x => /thon|saumon|cabillaud|crevette/.test(x))) tags.push('poisson');
  return { ...mkPlat('x' + id, nom, tags, 0, ing, t === 'col' ? 20 : 40), t, st }; });
/* Desserts protéinés (collations sucrées, avec leur fiche recette comme les plats) : dz = 'leger' (peu de calories) ou 'gourmand' */
const DESSERTS = [
 ['mousse', 'leger', 'Mousse au chocolat protéinée', { 'Fromage blanc 0 %': 150, 'Whey (protéine de lait)': 15, 'Cacao non sucré': 10, 'Miel': 10 }, 5, ['Verse le fromage blanc dans un bol.', 'Ajoute la whey, le cacao et le miel.', 'Fouette 1 à 2 minutes, jusqu’à ce qu’il n’y ait plus de grumeaux et que la crème soit aérée.', 'Verse dans un verre et laisse 1 heure au frais : la mousse se raffermit.']],
 ['mugcake', 'leger', 'Mug cake cacao et banane', { 'Banane': 60, 'Blancs d’œufs': 60, 'Whey (protéine de lait)': 20, 'Cacao non sucré': 10 }, 5, ['Écrase la banane à la fourchette dans une grande tasse.', 'Ajoute les blancs d’œufs, la whey et le cacao, puis mélange jusqu’à obtenir une pâte lisse.', 'Fais cuire au micro-ondes 1 min 30 à pleine puissance (la tasse ne doit être remplie qu’à moitié).', 'Si le dessus est encore liquide, remets 15 secondes. Laisse tiédir 2 minutes avant de manger.']],
 ['glaceskyr', 'leger', 'Glace skyr et fruits rouges', { 'Skyr': 150, 'Fruits rouges (surgelés)': 100, 'Miel': 10 }, 5, ['Sors les fruits rouges du congélateur au dernier moment.', 'Mets le skyr, les fruits encore congelés et le miel dans un mixeur.', 'Mixe par à-coups, en raclant les bords, jusqu’à une texture de glace.', 'Sers tout de suite, ou garde 30 minutes au congélateur si tu la veux plus ferme.']],
 ['tiralight', 'leger', 'Tiramisu léger au skyr et spéculoos', { 'Skyr': 150, 'Spéculoos': 16, 'Cacao non sucré': 5 }, 10, ['Prépare un peu de café et laisse-le refroidir.', 'Émiette les spéculoos au fond d’un verre et arrose-les de 2 cuillères de café.', 'Fouette le skyr pour le rendre crémeux et verse-le par-dessus.', 'Couvre et laisse au moins 1 heure au frais.', 'Saupoudre de cacao juste avant de servir.']],
 ['cheeselight', 'leger', 'Cheesecake léger en verrine', { 'Fromage blanc 0 %': 200, 'Spéculoos': 16, 'Fruits rouges (surgelés)': 80 }, 10, ['Émiette les spéculoos au fond d’une verrine et tasse avec le dos d’une cuillère.', 'Fouette le fromage blanc et verse-le sur les biscuits.', 'Fais décongeler les fruits rouges 1 minute au micro-ondes et laisse-les refroidir.', 'Dépose-les sur le dessus, puis garde 30 minutes au frais.']],
 ['bouchees', 'leger', 'Bouchées glacées yaourt et fruits', { 'Yaourt grec 0 %': 150, 'Fruits rouges (surgelés)': 80, 'Chocolat noir 70 %': 10 }, 10, ['Recouvre une assiette ou une plaque de papier cuisson.', 'Coupe les gros fruits, puis mélange-les avec le yaourt grec.', 'Forme des petits tas avec une cuillère, sans qu’ils se touchent.', 'Râpe le chocolat par-dessus.', 'Laisse au moins 2 heures au congélateur. Sors les bouchées 5 minutes avant de les manger.']],
 ['crepeprot', 'leger', 'Crêpes protéinées aux fruits', { 'Blancs d’œufs': 100, 'Flocons d’avoine': 20, 'Fromage blanc 0 %': 50, 'Fruits rouges (surgelés)': 50 }, 15, ['Mixe les blancs d’œufs, les flocons d’avoine et le fromage blanc jusqu’à une pâte lisse.', 'Chauffe une poêle antiadhésive à feu moyen, légèrement graissée avec un essuie-tout.', 'Verse une petite louche de pâte et étale-la en faisant tourner la poêle.', 'Cuis 1 minute par face, puis recommence avec le reste.', 'Garnis de fruits rouges, plie et sers chaud.']],
 ['nicecream', 'leger', 'Glace banane protéinée', { 'Banane': 120, 'Whey (protéine de lait)': 20, 'Lait demi-écrémé': 50 }, 5, ['La veille (ou au moins 4 heures avant), coupe la banane en rondelles et congèle-les.', 'Mets les rondelles congelées dans un mixeur avec la whey et le lait.', 'Mixe par à-coups en raclant les bords : la texture passe de grumeaux à une crème glacée.', 'Sers tout de suite.']],
 ['tiramisu', 'gourmand', 'Tiramisu protéiné au mascarpone', { 'Mascarpone': 40, 'Skyr': 120, 'Whey (protéine de lait)': 10, 'Spéculoos': 32, 'Sucre': 10, 'Cacao non sucré': 5 }, 15, ['Prépare du café et laisse-le refroidir.', 'Fouette le mascarpone avec le sucre pour l’assouplir.', 'Ajoute le skyr et la whey, puis mélange jusqu’à une crème lisse.', 'Trempe vite les spéculoos dans le café et pose-en la moitié au fond d’un verre.', 'Couvre de la moitié de la crème, puis recommence une couche de biscuits et de crème.', 'Laisse au moins 2 heures au frais et saupoudre de cacao avant de servir.']],
 ['cheesecake', 'gourmand', 'Cheesecake fondant protéiné', { 'Fromage frais léger': 100, 'Skyr': 80, 'Œufs': 60, 'Spéculoos': 24, 'Beurre': 10, 'Sucre': 15 }, 35, ['Préchauffe le four à 160 °C.', 'Fais fondre le beurre, mélange-le aux spéculoos émiettés et tasse au fond d’un ramequin.', 'Fouette le fromage frais, le skyr, l’œuf et le sucre jusqu’à une crème lisse.', 'Verse sur le biscuit et enfourne 25 minutes : le centre doit encore trembler un peu.', 'Laisse refroidir, puis mets au frais toute la nuit.']],
 ['cookiedough', 'gourmand', 'Pâte à cookie protéinée à la cuillère', { 'Flocons d’avoine': 40, 'Whey (protéine de lait)': 20, 'Beurre de cacahuète': 20, 'Chocolat noir 70 %': 10, 'Lait demi-écrémé': 30 }, 10, ['Mixe les flocons d’avoine pour en faire une farine.', 'Mélange dans un bol la farine d’avoine et la whey.', 'Ajoute le beurre de cacahuète et le lait, puis travaille à la cuillère jusqu’à une pâte épaisse.', 'Hache le chocolat en pépites et incorpore-le.', 'Mange à la cuillère, ou laisse 30 minutes au frais. Aucune cuisson.']],
 ['brownie', 'gourmand', 'Brownie protéiné', { 'Chocolat noir 70 %': 30, 'Œufs': 60, 'Whey (protéine de lait)': 20, 'Beurre': 10, 'Sucre': 10 }, 20, ['Préchauffe le four à 180 °C.', 'Fais fondre le chocolat et le beurre 1 minute au micro-ondes, puis mélange.', 'Ajoute le sucre et l’œuf et fouette.', 'Incorpore la whey sans trop travailler la pâte.', 'Verse dans un petit moule ou un ramequin et cuis 10 minutes : le cœur doit rester moelleux.', 'Laisse tiédir 5 minutes avant de démouler.']],
 ['fondant', 'gourmand', 'Fondant à la pâte à tartiner', { 'Pâte à tartiner': 30, 'Œufs': 60, 'Whey (protéine de lait)': 20, 'Farine': 10 }, 5, ['Casse l’œuf dans une grande tasse et bats-le à la fourchette.', 'Ajoute la whey et la farine et mélange sans grumeaux.', 'Ajoute la moitié de la pâte à tartiner et mélange.', 'Pose le reste au milieu, sans mélanger.', 'Cuis 1 minute au micro-ondes : le centre reste coulant.']],
 ['bananabread', 'gourmand', 'Banana bread protéiné aux pépites', { 'Banane': 80, 'Flocons d’avoine': 40, 'Œufs': 60, 'Whey (protéine de lait)': 15, 'Chocolat noir 70 %': 15 }, 35, ['Préchauffe le four à 180 °C.', 'Écrase la banane à la fourchette.', 'Ajoute l’œuf, les flocons d’avoine et la whey, puis mélange.', 'Hache le chocolat en pépites et incorpore-le.', 'Verse dans un petit moule et cuis 25 minutes : la lame d’un couteau doit ressortir sèche.', 'Laisse refroidir avant de démouler.']],
 ['pancakechoc', 'gourmand', 'Pancakes protéinés et pâte à tartiner', { 'Flocons d’avoine': 40, 'Œufs': 60, 'Skyr': 80, 'Pâte à tartiner': 25 }, 15, ['Mixe les flocons d’avoine, l’œuf et le skyr, puis laisse reposer la pâte 5 minutes.', 'Chauffe une poêle antiadhésive à feu moyen.', 'Verse des petites cuillères de pâte.', 'Retourne quand des bulles apparaissent (environ 1 min 30), puis cuis encore 1 minute.', 'Empile les pancakes et nappe de pâte à tartiner.']],
 ['boules', 'gourmand', 'Boules dattes, amandes et chocolat', { 'Dattes': 40, 'Amandes': 15, 'Whey (protéine de lait)': 20, 'Chocolat noir 70 %': 10 }, 15, ['Retire les noyaux des dattes et fais-les tremper 5 minutes dans l’eau chaude si elles sont sèches.', 'Mixe les amandes en petits morceaux.', 'Ajoute les dattes égouttées, la whey et un filet d’eau, puis mixe jusqu’à une pâte qui colle.', 'Hache le chocolat et mélange-le à la pâte.', 'Roule des petites boules entre tes mains humides.', 'Laisse au moins 30 minutes au frais.']],
 /* vus sur les réseaux, en version protéinée (2026-12-25) */
 ['japonais', 'reseaux', 'Cheesecake japonais au skyr et biscuits', { 'Skyr': 200, 'Spéculoos': 16 }, 5, ['Verse le skyr dans un verre ou dans son pot.', 'Plante les biscuits debout dans le skyr, puis couvre.', 'Laisse une nuit au frais : les biscuits deviennent fondants comme une base de cheesecake.', 'Mange à la cuillère, avec un peu de cacao ou de fruits si tu veux.']],
 ['coque', 'reseaux', 'Yaourt à la coque de chocolat qui craque', { 'Skyr': 170, 'Fruits rouges (surgelés)': 60, 'Chocolat noir 70 %': 15 }, 10, ['Mets le skyr et les fruits dans un bol et lisse le dessus.', 'Fais fondre le chocolat 30 secondes par 30 secondes au micro-ondes.', 'Verse-le en fine couche sur le skyr, étale vite.', '10 minutes au congélateur, puis casse la coque à la cuillère.']],
 ['dubai', 'reseaux', 'Verrine façon chocolat de Dubaï', { 'Skyr': 170, 'Crème de pistache': 10, 'Kadaïf (cheveux d’ange)': 10, 'Chocolat noir 70 %': 10 }, 15, ['Coupe le kadaïf en petits brins et dore-le à la poêle à sec jusqu’à ce qu’il croustille.', 'Mélange-le avec la crème de pistache.', 'Verse le skyr dans un verre, ajoute le mélange pistache.', 'Couvre du chocolat fondu et laisse 10 minutes au frais.']],
 ['bakedoats', 'reseaux', 'Baked oats, le porridge façon gâteau', { 'Flocons d’avoine': 30, 'Blancs d’œufs': 80, 'Banane': 60, 'Fromage blanc 0 %': 60, 'Cacao non sucré': 5 }, 25, ['Préchauffe le four à 180 °C.', 'Mixe tous les ingrédients avec une pincée de levure.', 'Verse dans un petit moule ou un ramequin.', 'Enfourne 18 à 20 minutes (ou 2 minutes au micro-ondes). Mange tiède.']],
 ['snickers', 'reseaux', 'Yaourt glacé façon barre cacahuète-caramel', { 'Skyr': 150, 'Dattes': 20, 'Beurre de cacahuète': 8, 'Chocolat noir 70 %': 10 }, 10, ['Étale le skyr sur une assiette couverte de papier cuisson.', 'Parsème de dattes en petits morceaux et de beurre de cacahuète en filets.', 'Ajoute le chocolat fondu.', '1 heure au congélateur, puis casse en morceaux.']],
 ['ecorce', 'reseaux', 'Écorce de yaourt glacé aux fraises', { 'Skyr': 200, 'Fraises': 80, 'Miel': 5, 'Chocolat noir 70 %': 5 }, 10, ['Mélange le skyr et le miel.', 'Étale en couche fine sur du papier cuisson.', 'Ajoute les fraises en lamelles et des copeaux de chocolat.', '2 heures au congélateur, casse en éclats et mange sans attendre.']],
 ['cottageglace', 'reseaux', 'Glace au cottage cheese et cacao', { 'Cottage cheese': 200, 'Cacao non sucré': 8, 'Miel': 12 }, 5, ['Mixe le cottage cheese, le cacao et le miel très longtemps, jusqu’à ce que ce soit parfaitement lisse.', 'Verse dans une boîte.', '2 à 3 heures au congélateur en remuant une fois.', 'Laisse ramollir 5 minutes avant de servir.']],
 ['fraisespot', 'reseaux', 'Fraises au chocolat en pot', { 'Fraises': 120, 'Skyr': 150, 'Chocolat noir 70 %': 12 }, 10, ['Coupe les fraises en morceaux et mets-les au fond d’un pot.', 'Couvre de skyr.', 'Verse le chocolat fondu en couche fine.', '10 minutes au frais, puis casse le chocolat à la cuillère.']],
 ['toastcustard', 'reseaux', 'Toast façon flan aux fruits rouges', { 'Pain complet': 40, 'Skyr': 100, 'Œufs': 30, 'Fruits rouges (surgelés)': 50, 'Miel': 5 }, 15, ['Creuse le centre de la tranche avec le dos d’une cuillère.', 'Mélange skyr, œuf battu et miel, verse dans le creux.', 'Ajoute les fruits.', '10 minutes à l’air fryer à 180 °C (ou 12 au four).']],
 ['tiraoats', 'reseaux', 'Tiramisu aux flocons d’avoine', { 'Flocons d’avoine': 30, 'Lait demi-écrémé': 60, 'Skyr': 150, 'Whey (protéine de lait)': 10, 'Cacao non sucré': 5 }, 10, ['Mélange les flocons avec le lait et 2 cuillères de café fort.', 'Tasse au fond d’un bocal.', 'Mélange skyr et whey, verse par-dessus.', 'Une nuit au frais, cacao au moment de servir.']],
 ['fluff', 'reseaux', 'Mousse glacée géante (protein fluff)', { 'Fruits rouges (surgelés)': 150, 'Whey (protéine de lait)': 25, 'Lait demi-écrémé': 30 }, 10, ['Mets les fruits encore congelés dans le bol d’un robot.', 'Mixe par à-coups jusqu’à obtenir des miettes.', 'Ajoute la whey et le lait.', 'Fouette 5 minutes au batteur : le volume triple. Mange tout de suite.']],
 ['basque', 'reseaux', 'Cheesecake basque protéiné', { 'Fromage blanc 0 %': 150, 'Œufs': 60, 'Sucre': 8, 'Farine': 5 }, 35, ['Préchauffe le four à 220 °C.', 'Fouette tous les ingrédients jusqu’à ce que ce soit lisse.', 'Verse dans un ramequin chemisé de papier cuisson.', '25 minutes au four : le dessus doit être bien foncé. Laisse refroidir puis 2 heures au frais.']],
 ['cafeprot', 'reseaux', 'Café glacé protéiné', { 'Lait demi-écrémé': 200, 'Whey (protéine de lait)': 20 }, 5, ['Prépare un expresso et laisse-le tiédir.', 'Secoue le lait et la whey dans un shaker.', 'Remplis un grand verre de glaçons, verse le lait.', 'Ajoute le café par-dessus, mélange.']]
].map(([id, dz, nom, ing, min, et]) => { const d = { ...mkPlat('x' + id, nom, [], min, ing, 20), t: 'col', st: 'sucre', dz }; ETAPES[d.id] = et; DESSERT_ID.set(d.id, d); return d; });
/* Gâteaux et desserts ajoutés le 29/12, pour une portion */
DESSERTS.push(...[
 ['compotepp', 'leger', 'Compote pommes et poires maison', { 'Pomme': 120, 'Poire': 100 }, 20, ['Épluche et coupe les fruits en dés.', 'Mets-les dans une casserole avec 3 cuillères d’eau et de la cannelle.', 'Couvre et cuis 15 minutes.', 'Écrase à la fourchette ou mixe.']],
 ['pommefour', 'leger', 'Pomme au four à la cannelle', { 'Pomme': 180, 'Miel': 8, 'Amandes': 8 }, 30, ['Évide la pomme et pose-la dans un ramequin.', 'Garnis le centre de miel, d’amandes concassées et de cannelle.', 'Enfourne 25 minutes à 180 °C.']],
 ['saladefruits', 'leger', 'Salade de fruits frais', { 'Orange': 100, 'Kiwi': 80, 'Pomme': 80, 'Banane': 50 }, 10, ['Pèle et coupe tous les fruits.', 'Mélange dans un bol avec un filet de jus de citron.', 'Garde 15 minutes au frais.']],
 ['poirepochee', 'leger', 'Poire pochée et chocolat', { 'Poire': 170, 'Chocolat noir 70 %': 10, 'Sucre': 8 }, 25, ['Épluche la poire entière.', 'Fais-la cuire 20 minutes à petit feu dans l’eau sucrée.', 'Égoutte et nappe de chocolat fondu.']],
 ['rizaulaitleger', 'leger', 'Riz au lait léger à la vanille', { 'Riz rond': 30, 'Lait demi-écrémé': 200, 'Sucre': 8 }, 35, ['Porte le lait à ébullition avec la vanille.', 'Ajoute le riz et baisse le feu.', 'Cuis 30 minutes en remuant souvent.', 'Sucre en fin de cuisson.']],
 ['semoulelait', 'leger', 'Semoule au lait', { 'Semoule': 25, 'Lait demi-écrémé': 200, 'Sucre': 8 }, 10, ['Fais chauffer le lait.', 'Verse la semoule en pluie en fouettant.', 'Cuis 5 minutes à feu doux, sucre.', 'Sers tiède ou froid.']],
 ['ileflottante', 'leger', 'Île flottante légère', { 'Lait demi-écrémé': 120, 'Œufs': 30, 'Blancs d’œufs': 60, 'Sucre': 12 }, 25, ['Fouette le jaune avec la moitié du sucre, ajoute le lait chaud.', 'Épaissis à feu très doux sans faire bouillir, puis réfrigère.', 'Monte les blancs avec le reste du sucre.', 'Cuis-les 30 secondes au micro-ondes et pose-les sur la crème.']],
 ['flanoeufs', 'leger', 'Flan aux œufs maison', { 'Lait demi-écrémé': 150, 'Œufs': 60, 'Sucre': 12 }, 45, ['Préchauffe le four à 160 °C.', 'Fouette l’œuf et le sucre, ajoute le lait tiède et la vanille.', 'Verse dans un ramequin posé dans un plat d’eau chaude.', 'Cuis 35 minutes puis réfrigère.']],
 ['clafoutisrouge', 'leger', 'Clafoutis aux fruits rouges', { 'Fruits rouges (surgelés)': 100, 'Œufs': 60, 'Lait demi-écrémé': 80, 'Farine': 15, 'Sucre': 10 }, 35, ['Préchauffe le four à 180 °C.', 'Fouette l’œuf, le sucre, la farine et le lait.', 'Mets les fruits dans un ramequin et verse la pâte.', 'Cuis 30 minutes.']],
 ['mangueskyr', 'leger', 'Verrine mangue, skyr et coco', { 'Mangue': 100, 'Skyr': 150, 'Noix de coco râpée': 6 }, 5, ['Coupe la mangue en dés.', 'Alterne skyr et mangue dans un verre.', 'Termine par la noix de coco.']],
 ['sorbetmangue', 'leger', 'Sorbet minute mangue et banane', { 'Mangue': 120, 'Banane': 60, 'Yaourt grec 0 %': 60 }, 5, ['Congèle la mangue et la banane en morceaux à l’avance.', 'Mixe-les encore gelées avec le yaourt.', 'Sers tout de suite.']],
 ['crepeslegeres', 'leger', 'Crêpes légères (2 crêpes)', { 'Farine': 30, 'Œufs': 30, 'Lait demi-écrémé': 80, 'Compote sans sucres ajoutés': 50 }, 20, ['Fouette la farine et l’œuf, puis ajoute le lait peu à peu.', 'Laisse reposer 10 minutes.', 'Cuis dans une poêle chaude à peine huilée, 1 minute par face.', 'Garnis de compote.']],
 ['crumbleleger', 'leger', 'Crumble pomme et avoine léger', { 'Pomme': 150, 'Flocons d’avoine': 20, 'Beurre': 6, 'Miel': 6 }, 30, ['Coupe la pomme en dés dans un ramequin.', 'Frotte flocons, beurre et miel du bout des doigts.', 'Répartis sur la pomme.', 'Cuis 25 minutes à 180 °C.']],
 ['gateauyaourtleger', 'leger', 'Petit gâteau au yaourt léger', { 'Yaourt grec 0 %': 40, 'Farine': 25, 'Œufs': 30, 'Sucre': 10 }, 25, ['Préchauffe le four à 180 °C.', 'Mélange le yaourt, l’œuf et le sucre.', 'Ajoute la farine avec un peu de levure.', 'Verse dans un petit moule et cuis 18 minutes.']],
 ['soupeorange', 'leger', 'Carpaccio d’orange et kiwi au miel', { 'Orange': 150, 'Kiwi': 80, 'Miel': 6 }, 10, ['Pèle l’orange à vif et le kiwi.', 'Coupe-les en fines rondelles.', 'Dispose sur une assiette, ajoute le miel et de la menthe.']],
 ['crepes', 'gourmand', 'Crêpes maison (3 crêpes)', { 'Farine': 45, 'Œufs': 45, 'Lait demi-écrémé': 110, 'Beurre': 6, 'Sucre': 8 }, 25, ['Fouette la farine, le sucre et les œufs.', 'Ajoute le lait puis le beurre fondu.', 'Laisse reposer 15 minutes.', 'Cuis dans une poêle chaude, 1 minute par face.']],
 ['gaufres', 'gourmand', 'Gaufres maison', { 'Farine': 40, 'Œufs': 30, 'Lait demi-écrémé': 60, 'Beurre': 15, 'Sucre': 10 }, 25, ['Fouette la farine, le sucre et l’œuf.', 'Ajoute le lait, le beurre fondu et un peu de levure.', 'Cuis dans le gaufrier 4 minutes.']],
 ['gateauyaourt', 'gourmand', 'Gâteau au yaourt aux pépites', { 'Yaourt grec 0 %': 30, 'Farine': 30, 'Sucre': 18, 'Œufs': 30, 'Beurre': 10, 'Chocolat noir 70 %': 10 }, 30, ['Préchauffe le four à 180 °C.', 'Mélange yaourt, sucre et œuf.', 'Ajoute la farine avec un peu de levure, le beurre fondu et les pépites.', 'Cuis 20 minutes dans un petit moule.']],
 ['fondantchoc', 'gourmand', 'Fondant au chocolat', { 'Chocolat noir 70 %': 35, 'Beurre': 20, 'Œufs': 45, 'Sucre': 12, 'Farine': 8 }, 20, ['Préchauffe le four à 210 °C.', 'Fais fondre le chocolat et le beurre.', 'Ajoute l’œuf battu avec le sucre, puis la farine.', 'Cuis 9 minutes en ramequin : le cœur reste coulant.']],
 ['moussechoc', 'gourmand', 'Mousse au chocolat de grand-mère', { 'Chocolat noir 70 %': 40, 'Œufs': 60 }, 20, ['Fais fondre le chocolat.', 'Ajoute le jaune d’œuf.', 'Monte le blanc en neige et incorpore-le doucement.', 'Laisse 3 heures au frais. Contient de l’œuf cru : à manger le jour même.']],
 ['cookies', 'gourmand', 'Cookies aux pépites (2 cookies)', { 'Farine': 30, 'Beurre': 15, 'Sucre': 18, 'Œufs': 15, 'Chocolat noir 70 %': 15 }, 25, ['Préchauffe le four à 180 °C.', 'Mélange beurre mou et sucre, puis l’œuf.', 'Ajoute la farine et les pépites.', 'Forme 2 boules et cuis 12 minutes.']],
 ['muffinpepites', 'gourmand', 'Muffin aux pépites de chocolat', { 'Farine': 30, 'Sucre': 15, 'Lait demi-écrémé': 30, 'Œufs': 25, 'Beurre': 12, 'Chocolat noir 70 %': 12 }, 30, ['Préchauffe le four à 180 °C.', 'Mélange farine, sucre et un peu de levure.', 'Ajoute œuf, lait et beurre fondu sans trop remuer.', 'Ajoute les pépites et cuis 20 minutes.']],
 ['painperdu', 'gourmand', 'Pain perdu', { 'Pain de mie': 70, 'Œufs': 60, 'Lait demi-écrémé': 60, 'Sucre': 10, 'Beurre': 8 }, 15, ['Fouette l’œuf, le lait et le sucre.', 'Trempe les tranches des deux côtés.', 'Dore-les 2 minutes par face dans le beurre.']],
 ['rizaulait', 'gourmand', 'Riz au lait crémeux', { 'Riz rond': 40, 'Lait demi-écrémé': 220, 'Sucre': 18, 'Beurre': 8 }, 40, ['Porte le lait à ébullition avec la vanille.', 'Ajoute le riz et cuis 35 minutes à feu doux.', 'Ajoute le sucre et le beurre, mélange.', 'Sers tiède ou froid.']],
 ['crumblebeurre', 'gourmand', 'Crumble aux pommes', { 'Pomme': 150, 'Farine': 30, 'Beurre': 20, 'Sucre': 15 }, 35, ['Coupe les pommes dans un ramequin.', 'Frotte farine, beurre et sucre en sable grossier.', 'Couvre les pommes.', 'Cuis 30 minutes à 180 °C.']],
 ['moelleuxpoire', 'gourmand', 'Moelleux poire et chocolat', { 'Poire': 100, 'Farine': 20, 'Œufs': 45, 'Sucre': 12, 'Chocolat noir 70 %': 15, 'Beurre': 10 }, 30, ['Préchauffe le four à 180 °C.', 'Fais fondre chocolat et beurre.', 'Ajoute œuf, sucre et farine.', 'Verse sur la poire en dés et cuis 20 minutes.']],
 ['cremechoc', 'gourmand', 'Crème au chocolat', { 'Lait demi-écrémé': 150, 'Chocolat noir 70 %': 25, 'Farine': 8, 'Sucre': 10 }, 15, ['Délaie la farine dans un peu de lait froid.', 'Chauffe le reste avec le chocolat et le sucre.', 'Ajoute la farine délayée et fouette jusqu’à épaississement.', 'Verse en pot et réfrigère.']],
 ['congolais', 'gourmand', 'Rochers à la noix de coco', { 'Noix de coco râpée': 30, 'Blancs d’œufs': 25, 'Sucre': 20 }, 25, ['Préchauffe le four à 170 °C.', 'Mélange la coco, le blanc et le sucre.', 'Forme des petits tas sur du papier cuisson.', 'Cuis 15 minutes, ils doivent juste dorer.']],
 ['tartepomme', 'gourmand', 'Tarte fine aux pommes', { 'Rouleau de pâte brisée': 45, 'Pomme': 120, 'Sucre': 10, 'Beurre': 6 }, 35, ['Découpe un rond de pâte et pique-le.', 'Range dessus de fines lamelles de pomme.', 'Ajoute le sucre et le beurre.', 'Cuis 25 minutes à 200 °C.']],
 ['bananasplit', 'gourmand', 'Banane rôtie chocolat et amandes', { 'Banane': 120, 'Chocolat noir 70 %': 20, 'Amandes': 10, 'Yaourt grec 0 %': 60 }, 15, ['Fends la banane dans sa peau et glisse le chocolat.', 'Passe 10 minutes au four à 200 °C.', 'Ajoute le yaourt et les amandes.']]
].map(([id, dz, nom, ing, min, et]) => { const d = { ...mkPlat('x' + id, nom, [], min, ing, 20), t: 'col', st: 'sucre', dz }; ETAPES[d.id] = et; DESSERT_ID.set(d.id, d); return d; }));
PETITS.push(...DESSERTS);
/* Mes collations / petits-déj ajoutés à la main : mxpxu.<id> = { nom, kcal, p, st, t } (pas d'ingrédients, donc rien dans la liste de courses) */
const mesPetits = () => Object.entries(S().mxpxu || {}).filter(([, v]) => v?.nom).map(([id, v]) => ({ id, nom: String(v.nom), kcal: Math.round(+v.kcal || 0), p: Math.round(+v.p || 0), st: v.st === 'sale' ? 'sale' : 'sucre', t: v.t === 'pdj' ? 'pdj' : 'col', tags: [], ing: {}, perso: 1, u: +v.u || 0 })).sort((a, b) => b.u - a.u);
const allPetits = () => [...mesPetits(), ...PETITS];
const petitById = id => allPetits().find(x => x.id === id);
/* Choisis pour la semaine (liste de courses) */
const petitsSem = wk => arr(S().mxpx?.[wk || curWeek()]).filter(petitById);
const ENTIER = /^(Œufs|Galettes|Tortillas|Compote)/;
/* Une portion à la taille de la personne : œufs et fruits en entiers ou demis, le reste à 5 g près ; kcal recalculées */
function dose(x, f) {
 if (!Object.keys(x.ing).length) return { ing: {}, kcal: Math.round(x.kcal * f), p: Math.round(x.p * f) };
 const ing = {}; for (const [n, g] of Object.entries(x.ing)) { const u = ING[n]?.[3], h = ENTIER.test(n) ? 1 : 2; ing[n] = u ? Math.max(1 / h, Math.round(g * f / u * h) / h) * u : Math.max(5, Math.round(g * f / 5) * 5); }
 let kcal = 0, p = 0; for (const n in ing) { kcal += ING[n][0] * ing[n] / 100; p += ING[n][1] * ing[n] / 100; }
 return { ing, kcal: Math.round(kcal), p: Math.round(p) };
}
const UN = { 'Spéculoos': ['spéculoos', 'spéculoos'], 'Œufs': ['œuf', 'œufs'], 'Banane': ['banane', 'bananes'], 'Pomme': ['pomme', 'pommes'], 'Avocat': ['avocat', 'avocats'], 'Tortillas de blé': ['wrap', 'wraps'], 'Galettes de riz': ['galette de riz', 'galettes de riz'], 'Compote sans sucres ajoutés': ['compote', 'compotes'], 'Barre protéinée': ['barre protéinée', 'barres protéinées'], 'Clémentines': ['clémentine', 'clémentines'] };
const dosage = ing => Object.entries(ing).map(([n, g]) => { const u = ING[n]?.[3]; if (u) { const k = g / u, w = UN[n] || [n.toLowerCase(), n.toLowerCase()]; return `${k === 0.5 ? '½' : String(k).replace('.5', ' ½')} ${k > 1 ? w[1] : w[0]}`; }
 return `${n.replace(/ \(.*\)$/, '').replace(/ 0 %| 70 %/, '').toLowerCase()} ${g} ${/^(Lait|Boisson)/.test(n) ? 'ml' : 'g'}`; }).join(' · ');
const FOLD = new Set();
const fo = k => `data-fold="${k}" ${FOLD.has(k) ? 'open' : ''}`;
document.addEventListener('toggle', e => { const k = e.target?.dataset?.fold; if (k) e.target.open ? FOLD.add(k) : FOLD.delete(k); }, true);
const macro = (kcal, p) => { const r = Math.max(0, kcal - p * 4); return { kcal, p, c: Math.round(r * 0.55 / 4), f: Math.round(r * 0.45 / 9) }; };
/* Choix des idées : d'abord celles choisies pour la semaine, au goût de la personne (sucré / salé, régimes, n'aime pas) */
function pool(t, st, pf, wk) {
 const ok = allPetits().filter(x => x.t === t && !bloque(pf, x)), mine = petitsSem(wk).map(id => ok.find(x => x.id === id)).filter(x => x && x.t === t);
 const by = L => L.filter(x => x.st === st);
 return by(mine).length ? by(mine) : mine.length ? mine : by(ok).length ? by(ok) : ok.length ? ok : allPetits().filter(x => x.t === t);
}
/* Idées de petit-déjeuner et de collation, à la bonne portion et selon l'objectif : montrées quand on ajoute à ce repas.
   b = petit-déjeuner, s = collation. tour fait défiler les propositions (« Autres idées »). */
const BUTS = { cut: 'peu de calories, beaucoup de protéines', slow: 'peu de calories, beaucoup de protéines', bulk: 'riches en protéines pour le muscle', gain: 'plus caloriques pour prendre du poids', keep: 'pour garder ton poids' };
function ideesRepas(meal, tour = 0, n = 4) {
 if (meal !== 'b' && meal !== 's') return null;
 const me = window.MX?.me?.(), prof = S().mxp?.[me] || {}, but = window.MX?.goal?.() || 'keep';
 const T = +window.MX?.targetsToday?.()?.kcal || 0, pdj = meal === 'b';
 const st = (pdj ? prof.pdj : prof.col) === 'sale' ? 'sale' : 'sucre';
 const pf = profils().find(x => x.id === me) || { nogo: [], non: [], aime: [], part: 1 };
 const maigrir = but === 'cut' || but === 'slow', gain = but === 'gain';
 const part = T * (pdj ? (maigrir ? 0.22 : gain ? 0.28 : 0.25) : (maigrir ? 0.08 : gain ? 0.15 : 0.1));
 const doser = x => { const f = T ? Math.max(0.7, Math.min(1.5, part / x.kcal)) : 1, d = dose(x, f); return { id: x.id, nom: x.nom, ...macro(d.kcal, d.p), dos: dosage(d.ing), src: `jt:${x.id}` }; };
 /* Les miennes (ajoutées à la main ou choisies pour la semaine) restent en tête ; le reste est classé selon l'objectif */
 const choisies = new Set([...petitsSem(curWeek()), ...mesPetits().map(x => x.id)]), tous = pool(pdj ? 'pdj' : 'col', st, pf, 'aucune');
 const ok = allPetits().filter(x => x.t === (pdj ? 'pdj' : 'col') && x.st === st && !bloque(pf, x));
 const L = ok.length ? ok : tous, mine = L.filter(x => choisies.has(x.id)).map(doser);
 let autres = L.filter(x => !choisies.has(x.id)).map(doser);
 const dens = x => x.p / Math.max(1, x.kcal);
 if (maigrir) autres.sort((a, b) => dens(b) - dens(a)); else if (but === 'bulk') autres.sort((a, b) => b.p - a.p); else if (gain) autres.sort((a, b) => b.kcal - a.kcal);
 /* On ne garde que la meilleure moitié pour l'objectif, puis on tourne (chaque jour et à chaque « Autres idées ») */
 if (but !== 'keep') autres = autres.slice(0, Math.max(n * 2, Math.ceil(autres.length / 2)));
 const tete = mine.slice(0, 2), k = Math.max(0, n - tete.length), o = autres.length ? (Math.floor(Date.now() / 864e5) + tour * k) % autres.length : 0;
 return { st, but: T ? BUTS[but] || BUTS.keep : '', L: [...tete, ...[...autres.slice(o), ...autres.slice(0, o)].slice(0, k)] };
}
/* Sucré ou salé, retenu dans le profil */
function gout(meal, v) { const me = window.MX?.me?.(); if (me) window.MM?.setMany?.({ [`mxp.${me}.${meal === 'b' ? 'pdj' : 'col'}`]: v === 'sale' ? 'sale' : 'sucre' }); }

/* Semaine d'un jour du journal (le lundi), comme curWeek : samedi et dimanche préparent la semaine suivante */
function weekOf(ds) { const d = new Date(ds + 'T12:00'), w = d.getDay(); d.setDate(d.getDate() + (w === 0 ? 1 : w === 6 ? 2 : 1 - w)); return ymd(d); }
/* Plats préparés au choix : les plats de la semaine du jour donné, avec la portion de la personne pour ce repas
   et le nombre de repas prévus (n). Le journal compte ce qui est déjà mangé pour afficher ce qui reste. */
function platsJour(me, meal, ds) {
 const wd = new Date(ds + 'T12:00').getDay(); if (!(wd >= 1 && wd <= 5)) return null;
 const wk = weekOf(ds), pl = plan(wk), pf = profils().find(x => x.id === me); if (!pf || pl.m === 'grille' || !pl.d.length || !pl.who.includes(me)) return null;
 if (meal === 'd' && pl.c !== 'both') return null;
 const sl = slots(pl), mon = new Date(wk + 'T12:00'), jours = [0, 1, 2, 3, 4].map(i => { const d = new Date(mon); d.setDate(d.getDate() + i); return ymd(d); });
 return { wk, j: pl.j, jours, L: pl.d.map(id => { const d = byId(id), x = partOf(pf, d) * (meal === 'd' ? soirF(pl, d) : 1), kcal = d.kcal * x, p = d.p * x, rest = Math.max(0, kcal - p * 4);
  return { id, nom: d.nom, n: sl.filter(y => y === id).length, kcal: Math.round(kcal), p: Math.round(p), c: Math.round(rest * 0.55 / 4), f: Math.round(rest * 0.45 / 9), g: Math.round(poidsCuit(d) * x / 10) * 10 }; }) };
}
/* Plats du meal prep prévus aujourd'hui pour un profil (ajoutés tout seuls au journal en jours fixes) */
/* Plats prévus un jour donné : en planning, la semaine va du lundi au dimanche ; en meal prep, du lundi au vendredi */
function duJour(ds) {
 const dt = new Date(ds + 'T12:00'), wd = dt.getDay(), i = (wd + 6) % 7, mon = new Date(dt); mon.setDate(mon.getDate() - i);
 if (orgG()) { const pl = plan(ymd(mon)); return { pl, i, mi: pl.g['l' + i] || null, so: pl.g['d' + i] || null }; }
 if (!(wd >= 1 && wd <= 5)) return null;
 const pl = plan(weekOf(ds)), sl = slots(pl); return { pl, i, mi: (pl.c === 'both' ? sl[i * 2] : sl[i]) || null, so: pl.c === 'both' ? sl[i * 2 + 1] || null : null };
}
function prevus(me) {
 const x = duJour(ymd(new Date())); if (!x || !x.pl.who.includes(me) || !x.pl.d.length) return [];
 const pl = x.pl, pf = profils().find(p => p.id === me); if (!pf) return [];
 const L = [['l', x.mi, 1]]; if (pl.c === 'both') L.push(['d', x.so, 0]);
 return L.filter(([, id]) => id && byId(id)).map(([meal, id, mid]) => { const d = byId(id), x = partOf(pf, d) * (mid ? 1 : soirF(pl, d)), bo = boostVal(boostsOf(me, id, pl.wk)), kcal = d.kcal * x + bo.kcal, p = d.p * x + bo.p, rest = Math.max(0, kcal - p * 4);
  return { meal, id, nom: d.nom, kcal: Math.round(kcal), p: Math.round(p), c: Math.round(rest * 0.55 / 4), f: Math.round(rest * 0.45 / 9), g: Math.round(poidsCuit(d) * x / 10) * 10 }; });
}


/* ---------- Nos recettes et notre planning ----------
   Nos recettes (mxnr.<id> = 1 ajouté, 0 retiré) : les plats que le foyer fait souvent. Les plats créés par le foyer y sont d'office.
   Notre planning : on place un plat à chaque midi et chaque soir ; le plat du midi peut couvrir 2 jours (cuisiné une fois). */
IC.note = '<path d="M5 4h14v11l-5 5H5z"/><path d="M19 15h-5v5M8 9h8M8 13h4"/>';
IC.heart = '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>';
const nosKey = d => baseOf(d.id);
const enNos = d => !!d.mine || S().mxnr?.[nosKey(d)] === 1; // « Mon livre » : les plats créés par le foyer et les plats ajoutés
/* petit cœur à côté d'un plat déjà dans « Mon livre », partout où on le retrouve */
const coeur = on => on ? `<span class="tf-lv" role="img" aria-label="Dans mon livre">${svg(IC.heart, 14)}</span>` : '';
const nosN = () => allPlats().filter(enNos).length;
const nrmQ = t => nrm(t).replace(/s\b/g, '');
/* Recherche des plats : une faute de frappe est tolérée (« poult », « carbonnara »), seulement pour un mot qu'aucun plat ne contient tel quel */
const fautes = (a, b, max) => { // distance d'édition (lettres inversées = 1 faute)
 if (Math.abs(a.length - b.length) > max) return max + 1; let p2 = null, p = Array.from({ length: b.length + 1 }, (_, j) => j);
 for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) { let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1); c[j] = v; } p2 = p; p = c; }
 return p[b.length];
};
const proche = (x, mot) => { if (x.length < 4) return false; const max = x.length >= 7 ? 2 : 1; return [x.length - 1, x.length, x.length + 1, mot.length].some(n => mot[0] === x[0] && fautes(x, mot.slice(0, n), max) <= max); };
/* nrmR et non nrm : nrm coupe à 40 lettres, la recherche perdait la fin des noms longs et les ingrédients */
const platTxt = d => nrmR(d.nom + ' ' + Object.keys(d.ing).join(' ')).replace(/s\b/g, '');
/* un mot court qui finit par « s » (« pois ») doit être un mot entier : sinon il devient « poi » et ramène les poivrons */
const motsQ = q => nrm(q).split(' ').filter(Boolean).map(b => { const x = nrmQ(b); return { x, entier: x !== b && x.length < 4 }; }).filter(w => w.x);
/* on cherche au début des mots (« ail » ne ramène pas la volaille) ; quelques débuts trompeurs sont écartés */
const FAUX = { poire: /^poireau/, lait: /^laitue/, mais: /^maison/ };
const contient = (t, w) => { if (w.x === 'pomme') t = t.replace(/pomme de terre/g, ''); const L = t.split(' '); return w.entier ? L.includes(w.x) : L.some(m => m.startsWith(w.x) && !FAUX[w.x]?.test(m)); };
/* « pommes de… » ou « … terr » en cours de frappe : on cherche des pommes de terre, pas des pommes */
const enTerre = w => w.includes('pomme') && w.some(x => x === 'de' || x !== 'pomme' && 'terre'.startsWith(x));
/* tous les mots tapés sont dans le texte ; « pommes de terre » reste une expression */
const aLesMots = (texte, q) => { const W = motsQ(q), t = nrmQ(texte); if (enTerre(W.map(w => w.x))) return W.every(w => t.split(' ').some(m => m.startsWith(w.x))); return W.every(w => contient(t, w)); };
let VOC = '';
const trouve = q => {
 const W = motsQ(q), w = W.map(z => z.x); if (!w.length) return () => true;
 VOC = [...PLATS, ...DESSERTS, ...mesPlats(), ...(RT.L || []).map(pubPlat)].map(platTxt).join(' ');
 const exact = w.map(x => VOC.includes(x));
 const terre = enTerre(w);
 return d => { const t = platTxt(d), mots = t.split(' '); return w.every((x, i) => (terre ? mots.some(m => m.startsWith(x)) : contient(t, W[i])) || (!exact[i] && mots.some(m => proche(x, m)))); };
};
/* Envies et régimes, dans Recettes et dans le choix d'un repas */
const ENVIES = [['plaisir', 'Plaisir'], ['reseaux', 'Réseaux'], ['leger', 'Léger'], ['prot', 'Protéiné'], ['rapide', 'Rapide'], ['vege', 'Végé'], ['vegan', 'Vegan'], ['diab', 'Diabète'], ['sg', 'Sans gluten']];
const avecEnvie = (d, e) => !e || d.tags.includes(e);
const envies = (e, attr) => `<div class="chips tf-rtch tf-envies" role="group" aria-label="Envie ou régime">${ENVIES.map(([k, l]) => `<button data-rg="${attr}" data-v="${k}" class="${e === k ? 'on' : ''}" aria-pressed="${e === k}">${l}</button>`).join('')}</div>`;
function grilleCard(pl) {
 const reste = liste().items.filter(x => !x.ok).length, nb = GK.filter(k => pl.g[k]).length, d0 = new Date(pl.wk + 'T12:00'), n = nosN(), auj = ymd(new Date());
 const cell = k => { const id = pl.g[k], d = id && byId(id), i = +k[1], midi = k[0] === 'l', hier = midi && i > 0 && pl.g['l' + (i - 1)] === id;
  const vk = d ? vizKind(d) : '', pic = d ? `<span class="tf-gpic tf-viz" data-viz="${vk}" aria-hidden="true">${window.DA ? window.DA.svg(d) : th(d)}</span>` : `<span class="tf-gpic tf-gvide" aria-hidden="true">${svg(IC.plus, 18)}</span>`;
  return `<div class="tf-gcell"><button class="tf-gsl${d ? ' on' : ''}" data-rg="slot" data-k="${k}" aria-label="${J7[i]} ${midi ? 'midi' : 'soir'} : ${d ? esc(d.nom) + (hier ? ', reste de la veille' : '') : 'rien de prévu, choisir un plat'}"><span class="tf-gm">${midi ? 'Midi' : 'Soir'}</span>${pic}<span class="grow">${d ? `<b>${esc(d.nom)}</b>${hier ? '<small>reste d’hier · cuisiné pour 2 midis</small>' : `<small class="mut">${d.kcal} kcal · ${d.p} g prot.${pl.k.includes(id) ? ' · cuisiné' : ''}</small>`}` : '<span class="tf-gch">Choisir un plat</span>'}</span>${d ? '' : svg(IC.chev, 16)}</button>${d ? `<button class="tf-gx" data-rg="gclr" data-k="${k}" aria-label="Retirer ${esc(d.nom)}">${svg(IC.x, 14)}</button>` : ''}</div>`; };
 return `<div class="card tf-plan"><div class="tf-phero"><div class="row" style="justify-content:space-between;align-items:baseline"><h3 style="margin:0">Notre semaine</h3><small>${nb} repas sur 14</small></div>
  <i class="tf-prog tf-gprog" aria-hidden="true"><i style="width:${Math.round(nb / 14 * 100)}%"></i></i>
  ${nb || reste ? `<button class="tf-pgo" data-rp="go-courses">${svg(IC.cart, 18)} Ma liste · ${reste} à acheter</button>` : `<button class="tf-pgo" data-rg="fill">${svg(IC.dice, 18)} Remplir ma semaine</button>`}</div>
  ${J7.map((j, i) => { const dt = new Date(d0); dt.setDate(dt.getDate() + i); const today = ymd(dt) === auj; return `<div class="tf-gday${today ? ' auj' : ''}" role="group" aria-label="${j} ${dt.getDate()}"><div class="tf-gdh"><b>${j}</b><small>${dt.getDate()} ${dt.toLocaleDateString('fr-FR', { month: 'short' })}</small>${today ? '<span class="tf-gtag">Aujourd’hui</span>' : ''}${noteJour(ymd(dt), `${j} ${dt.getDate()}`)}</div>${cell('l' + i)}${cell('d' + i)}</div>`; }).join('')}
  ${pl.d.some(id => !pl.k.includes(id)) ? `<button class="p big tf-cuis" data-rg="cuisem">${svg(IC.clock, 18)} Je cuisine ma semaine</button>` : pl.d.length ? '<p class="tf-done">Toute la semaine est cuisinée : bon appétit !</p>' : ''}
  <div class="tf-lnks tf-lrow">${nb || reste ? `<button data-rg="fill">${svg(IC.dice, 16)} Compléter au hasard</button>` : ''}<button data-rg="nos">${svg(IC.heart, 16)} Mon livre${n ? ` (${n})` : ''}</button></div>
  ${nb || pl.d.length ? `<details class="tf-lplus"><summary>Partager, tout effacer</summary><div class="tf-lnks tf-lrow">${pl.d.length ? `<button class="tf-shwk" data-rp="shwk">${svg(IC.share, 16)} Partager</button>` : ''}${nb ? `<button data-rg="vider">Tout effacer</button>` : ''}</div></details>` : ''}
  ${pl.d.length ? '' : `<p class="mut" style="font-size:var(--t-s);margin:8px 0 0">Touche un midi ou un soir pour y mettre un plat. Le plat du midi peut tenir 2 jours : tu le cuisines une fois.</p>`}
 </div><!--MORE-->`;
}

/* Note libre d'un jour (mxnt.<date>) : anniversaire, invités, sortie… Rangée par date, à part des plats :
   « Tout effacer », le hasard ou le changement de mode n'y touchent pas. */
const noteDe = d => String(S().mxnt?.[d] || '');
function noteJour(d, nom) {
 const t = noteDe(d);
 return t ? `<button class="tf-gnote" data-rg="note" data-d="${d}" aria-label="Note du ${nom} : ${esc(t)}. Modifier">${svg(IC.note, 16)}<span class="grow">${esc(t)}</span></button>`
  : `<button class="tf-gnadd" data-rg="note" data-d="${d}" aria-label="Ajouter une note au ${nom}">${svg(IC.plus, 14)} Note</button>`;
}
function openNote(d) {
 const t = noteDe(d), jour = new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
 if (!$('#rpm')) rgOpen();
 $('#rpm .sheet').innerHTML = `<div class="mx-top"><div class="row"><h3 class="grow" id="rpmt" style="margin:0">Note du ${jour}</h3><button class="tf-x" data-rp="close" aria-label="Fermer">${svg(IC.x)}</button></div></div>
  <label class="tf-lab" for="rgnote">Ce qu’il y a ce jour-là</label><input id="rgnote" data-d="${d}" value="${esc(t)}" maxlength="120" placeholder="Ex. Anniversaire de Léa, resto le soir" autocomplete="off" enterkeyhint="done">
  <button class="p big" data-rg="noteok" data-d="${d}" style="margin-top:12px">Enregistrer</button>${t ? `<button class="big" data-rg="notex" data-d="${d}">Effacer la note</button>` : ''}`;
 $('#rgnote').focus();
}
function garderNote(d, v) {
 const avant = noteDe(d) || undefined, t = String(v || '').trim().slice(0, 120) || undefined, m = MM();
 closePick();
 if (t !== avant) { m?.setMany?.({ [`mxnt.${d}`]: t }); m?.toast?.(t ? 'Note enregistrée' : 'Note effacée', { label: 'Annuler', fn: () => { m?.setMany?.({ [`mxnt.${d}`]: avant }); m?.rerender?.(); } }); }
 m?.rerender?.(); setTimeout(() => $(`#app [data-rg=note][data-d="${d}"]`)?.focus({ preventScroll: true }), 60);
}
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'rgnote') { e.preventDefault(); garderNote(e.target.dataset.d, e.target.value); } });

/* « Je cuisine ma semaine » : on choisit parmi les plats prévus, puis plan de cuisson (ou déjà cuisiné) */
let CS = null;
function cuisSheet() {
 const s = $('#rpm .sheet'); if (!s || !CS) return;
 const pl = plan(), L = pl.d.filter(id => !pl.k.includes(id)), n = L.filter(id => CS.has(id)).length;
 s.innerHTML = `<div class="mx-top"><div class="row"><h3 class="grow" id="rpmt" style="margin:0">Je cuisine ma semaine</h3><button class="tf-x" data-rp="close" aria-label="Fermer">${svg(IC.x)}</button></div></div>
  <p class="mut" style="margin:4px 0 0">Choisis les plats que tu cuisines maintenant. Une fois cuisinés, leurs ingrédients sortent de ton placard.</p>
  <ul class="tf-lib">${L.map(id => { const d = byId(id), nb = GK.filter(k => pl.g[k] === id).length || slots(pl).filter(x => x === id).length, on = CS.has(id); return `<li><button data-rg="cuistog" data-id="${esc(id)}" class="${on ? 'on' : ''}" aria-pressed="${on}"><span class="tf-ck">${on ? svg(IC.check, 18) : ''}</span>${th(d)}<span class="grow"><b>${esc(d.nom)}</b><small class="mut">${nb} repas${d.min ? ` · ${d.min} min` : ''}</small></span></button></li>`; }).join('')}</ul>
  <button class="p big" data-rg="cuisgo" ${n ? '' : 'disabled'} style="margin-top:12px">${svg(IC.clock, 18)} Lancer le plan de cuisson</button>
  <button class="big" data-rg="cuisfait" ${n ? '' : 'disabled'}>${svg(IC.check, 18)} Déjà cuisiné : retirer du placard</button>`;
}

/* ---------- Repas : semaine discrète + onglet Recettes (chercher, ajouter au livre ou à un menu) ---------- */
let RT = { tab: 'plan', f: 'tout', q: '', L: null, err: '', n: 40 }, MN = null;
function rtHead(pl) {
 const opts = semaines().map(wk => `<option value="${wk}"${wk === pl.wk ? ' selected' : ''}>${wkNom(wk)} · ${wkDates(wk)}</option>`).join('');
 return `<div class="tf-wk2"><label class="tf-wk2s"><span class="mut">Semaine du</span> <b>${wkDates(pl.wk)}</b> ${svg(IC.chev, 14)}<select data-rpc="wksel" aria-label="Changer de semaine">${opts}</select></label>${RT.tab === 'plan' && pl.m !== 'grille' ? `<button class="tf-wk2l" data-rp="go-courses">Ma liste</button>` : ''}</div>
 <div class="seg tf-rtseg" role="group" aria-label="Repas"><button data-rg="rtab" data-v="plan" class="${RT.tab === 'plan' ? 'on' : ''}" aria-pressed="${RT.tab === 'plan'}">Planning</button><button data-rg="rtab" data-v="rec" class="${RT.tab === 'rec' ? 'on' : ''}" aria-pressed="${RT.tab === 'rec'}">Recettes</button></div>`;
}
/* Toutes = Mon livre + De l'app + Les Toquis. Mon livre = plats créés par le foyer et recettes ajoutées depuis Découvrir ou les Toquis. */
const RTF = () => [['tout', 'Toutes'], ['livre', 'Mon livre'], ['stock', 'Avec mon placard'], ['facile', 'Faciles'], ['desserts', 'Desserts'], ['app', 'De l’app'], ['comm', GENS.les]];
const rtPlus = () => !!MM()?.fn; /* les Toquis sont gratuits, comme Découvrir */
function rtMine(d) {
 return `<div class="tf-gc tf-cc"><button class="tf-gb" data-rp="rec" data-id="${esc(d.id)}" aria-label="Voir la recette : ${esc(d.nom)}">${thBig(d)}<span class="tf-gt"><b>${esc(d.nom)}${d.mine ? coeur(enNos(d)) : ''}</b><small>${d.kcal} kcal · ${d.p} g prot.${d.min ? ` · ${d.min} min` : ''}</small>${vHint(d)}${sgBadge(d)}${placardBadge(d)}</span></button><div class="tf-ccb tf-rtb"><button class="p" data-rg="mnu" data-id="${esc(d.id)}" aria-label="Ajouter au menu : ${esc(d.nom)}">+ Menu</button></div>${d.mine ? '' : `<button class="tf-coeur" data-rg="livre" data-id="${esc(d.id)}" aria-pressed="${enNos(d)}" aria-label="${enNos(d) ? 'Retirer de mon livre' : 'Ajouter à mon livre'} : ${esc(d.nom)}">${svg(IC.heart, 20)}</button>`}</div>`;
}
const pubPlat = c => { const x = c.data || {}; regNut(x); return mkPlat('c' + c.id, c.nom, autoTags(x.ing || {}), +x.min || 0, x.ing || {}); };
function rtPub(c) {
 const d = pubPlat(c), vis = jpg(c.photo) ? `<span class="tf-gv tf-viz tf-art" data-viz="viande" aria-hidden="true"><img class="tf-gph" src="${c.photo}" alt=""></span>` : thBig(d);
 return `<div class="tf-gc tf-cc tf-ouvre" data-rp="pfiche" data-id="${c.id}">${vis}<span class="tf-gt"><b>${titreR(c)}${coeur(c.added || c.mine)}</b><small class="mut">${c.auteur_nom ? 'par ' + esc(c.auteur_nom) + ' · ' : ''}${c.n_ajouts} ajout${c.n_ajouts > 1 ? 's' : ''}</small><small>${d.kcal} kcal · ${d.p} g prot.</small>${sgBadge(d)}${placardBadge(d)}</span><div class="tf-ccb tf-rtb">${c.mine ? '<button disabled>Ta recette</button>' : `<button class="tf-rl" data-rp="cadd" data-id="${c.id}" ${c.added ? 'disabled' : ''}>${c.added ? 'Dans mon livre' : '+ Livre'}</button>`}</div></div>`;
}
function rtView() {
 const q = RT.q, f = RT.f, ok = trouve(q);
 const chip = ([k, l]) => `<button data-rg="rtf" data-v="${k}" class="${f === k ? 'on' : ''}" aria-pressed="${f === k}">${l}</button>`;
 const actif = f === 'app' || !!RT.e, chips = RTF().filter(x => x[0] !== 'app').map(chip).join('') + `<button class="tf-flt${actif ? ' on' : ''}" data-rg="rtfo" aria-expanded="${!!RT.fo}">Filtres ${svg('<path d="m7 10 5 5 5-5"/>', 14)}</button>`;
 /* « De l’app » et les envies : repliés, mais jamais cachés quand l’un d’eux filtre la liste */
 const plus = RT.fo || actif ? envies(RT.e, 'rte').replace('>', () => '>' + chip(RTF().find(x => x[0] === 'app'))) : '';
 const bon = d => ok(d) && avecEnvie(d, RT.e), mine = f === 'tout' ? mesPlats().filter(bon) : f === 'livre' ? [...allPlats(), ...DESSERTS].filter(d => enNos(d) && bon(d)) : [], app = f === 'stock' ? ideesPlacard().map(x => x.d).filter(bon) : f === 'tout' || f === 'app' ? [...PLATS.map(echange), ...DESSERTS].filter(bon) : f === 'desserts' ? DESSERTS.filter(bon) : f === 'facile' ? PLATS.filter(d => d.tags.includes('facile')).map(echange).filter(bon) : [];
 const pub = (f === 'comm' ? RT.L || [] : f === 'tout' && rtPlus() ? pubNeuves(RT.L, q) : []).filter(c => !RT.e || avecEnvie(pubPlat(c), RT.e));
 const all = [...mine.map(d => () => rtMine(d)), ...pub.map(c => () => rtPub(c)), ...app.map(d => () => rtMine(d))], vus = all.slice(0, RT.n);
 let body = vus.length ? `<div class="tf-grid">${vus.map(x => x()).join('')}</div>${all.length > vus.length ? `<button class="big tf-rtmore" data-rg="rtmore">Voir plus de recettes (${all.length - vus.length})</button>` : ''}` : '';
 if (f === 'comm' && RT.err) body = `<p class="tf-tkerr" role="alert">${esc(RT.err)}</p>`;
 else if (f === 'comm' && RT.L === null) body = '<p class="mut" role="status">Chargement…</p>';
 else if (!body && f === 'stock' && !q && !RT.e) body = `<div class="card">${window.MASC?.cherche() || ''}<h3 style="margin:0 0 4px">Pas encore d’idée</h3><p class="mut" style="margin:0 0 12px">Note ce que tu as dans ton placard et ton frigo : les plats que tu peux préparer apparaîtront ici.</p><button class="p big" data-rp="go-placard">Remplir mon placard</button></div>`;
 else if (!body) body = f === 'livre' && !q && !RT.e ? `<div class="card">${window.MASC?.cherche() || ''}<h3 style="margin:0 0 4px">Ton livre est vide</h3><p class="mut" style="margin:0 0 12px">Il réunit les plats que tu crées et les recettes que tu ajoutes depuis Découvrir ou ${GENS.les}.</p></div>` : `<p class="mut">Aucune recette ne correspond.</p>${creerBtn(q)}`;
 if (f === 'comm') body += `<button class="tf-implnk" data-rp="comm">Classement ${GENS.des}, signaler une recette</button>`;
 return `<button class="p big tf-nvr" data-rg="nvr">${svg(IC.plus, 20)} Ajouter ma recette</button><div class="tf-srch">${svg(IC.search, 18)}<input id="rtq" type="search" value="${esc(q)}" placeholder="${f === 'comm' ? `Chercher ${GENS.chez}` : 'Chercher un plat ou un ingrédient'}" autocomplete="off" aria-label="Chercher une recette"></div><div class="chips tf-rtch" role="group" aria-label="Où chercher">${chips}</div>${plus}<div id="rtres">${body}</div>`;
}
/* Redessine sans perdre le curseur dans la recherche */
function rtDraw() { /* on ne redessine que les résultats : le clavier reste ouvert pendant qu'on tape */
 const x = document.getElementById('rtres'); if (!x) { MM()?.rerender?.(); return; }
 const t = document.createElement('div'); t.innerHTML = rtView(); x.innerHTML = t.querySelector('#rtres').innerHTML;
}
const pubCherche = async q => { try { return await pubRpc('tf_pub_liste3', { p_q: q, p_tri: q ? 'top' : 'new', p_periode: 'tout', p_lim: 30 }) || []; } catch (e) { return await pubRpc('tf_pub_liste', { p_q: q, p_tri: 'new', p_lim: 30 }) || []; } };
/* Recettes des Toquis à mêler aux nôtres : ni les siennes, ni celles déjà dans le livre */
const pubNeuves = (L, q) => (L || []).filter(c => !c.mine && !c.added && aLesMots(c.nom + ' ' + Object.keys(c.data?.ing || {}).join(' '), q));
let rtSeq = 0;
async function rtLoad() {
 if (RT.f !== 'comm' && !rtPlus()) return;
 const s = ++rtSeq, q = RT.q; let L = null, err = ''; if (RT.f === 'comm') { RT.L = null; RT.err = ''; rtDraw(); }
 try { L = await pubCherche(q); } catch (e) { err = 'Impossible de charger pour le moment. Vérifie ta connexion.'; }
 if (s !== rtSeq) return; /* une recherche plus récente est partie */
 RT.L = L; RT.err = err; if (RT.tab === 'rec' && document.getElementById('rtq')) rtDraw();
}
function menuSheet() {
 const s = $('#rpm .sheet'); if (!s || !MN) return; const d = byId(MN.id), pl = plan(), d0 = new Date(pl.wk + 'T12:00');
 s.innerHTML = `<div class="mx-top"><div class="row"><h3 class="grow" id="rpmt" style="margin:0">Ajouter au menu</h3><button class="tf-x" data-rp="close" aria-label="Fermer">${svg(IC.x)}</button></div><p class="mut" style="margin:4px 0 0">${esc(d?.nom || '')}</p></div>
  ${d?.vf ? vChips(d, pl.who, 1) : ''}
  <div class="seg tf-mnd" role="group" aria-label="Jour">${J7.map((j, i) => { const dt = new Date(d0); dt.setDate(dt.getDate() + i); return `<button data-rg="mnd" data-v="${i}" class="${MN.i === i ? 'on' : ''}" aria-pressed="${MN.i === i}"><b>${j.slice(0, 3)}</b><small>${dt.getDate()}</small></button>`; }).join('')}</div>
  <div class="seg" role="group" aria-label="Repas">${[['l', 'Midi'], ['d', 'Soir']].map(([k, l]) => `<button data-rg="mnm" data-v="${k}" class="${MN.m === k ? 'on' : ''}" aria-pressed="${MN.m === k}">${l}</button>`).join('')}</div>
  ${pl.g[MN.m + MN.i] ? `<p class="mut">Remplace : ${esc(byId(pl.g[MN.m + MN.i])?.nom || '')}</p>` : ''}
  <button class="p big" data-rg="mnok" style="margin-top:12px">Ajouter ${J7[MN.i].toLowerCase()} ${MN.m === 'l' ? 'midi' : 'soir'}</button>`;
}
let rtTm = 0, rtTm2 = 0;
document.addEventListener('input', e => { if (e.target.id !== 'rtq') return; RT.q = e.target.value.slice(0, 40); RT.n = 40; clearTimeout(rtTm); clearTimeout(rtTm2); if (RT.f !== 'comm') rtTm = setTimeout(rtDraw, 120); if (RT.f === 'comm' || RT.f === 'tout') rtTm2 = setTimeout(rtLoad, 450); });
let GS = null, NR = null, gsTm = 0;
const rgOpen = () => { lastFocus = document.activeElement; document.body.insertAdjacentHTML('beforeend', `<div id="rpm" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rpmt"></div></div>`); };
function openSlot(k) { GS = { k, q: '', f: 'tout', L: RT.L && !RT.q ? RT.L : null, err: '' }; if (!$('#rpm')) rgOpen(); slotSheet(); $('#rpm [data-rp=close]')?.focus(); if (!GS.L) slotLoad(); }
function slotSheet() {
 const s = $('#rpm .sheet'); if (!s || !GS) return;
 const pl = plan(), k = GS.k, i = +k[1], midi = k[0] === 'l', cur = pl.g[k] && byId(pl.g[k]), who = pl.who, nx = midi && i < 6 ? 'l' + (i + 1) : null;
 if (GS.two === undefined) GS.two = !!nx && (!pl.g[nx] || (!!cur && pl.g[nx] === cur.id));
 const f = GS.f, q = GS.q, ok = trouve(q), avec = L => L.filter(d => ok(d) && avecEnvie(d, GS.e)).map(d => ({ d, no: refus(d, who) }));
 const pubs = L => GS.e ? (L || []).filter(c => avecEnvie(pubPlat(c), GS.e)) : L || [];
 const pref = d => (midi ? 0 : (d.tags.includes('soir') || d.tags.includes('rapide') ? -2 : 0)) + (d.tags.includes('maison') ? -1 : 0);
 const tri = L => L.sort((a, b) => (a.no.length > 0) - (b.no.length > 0) || pref(a.d) - pref(b.d));
 const quand = `${J7[i].toLowerCase()} ${midi ? 'midi' : 'soir'}`, plus = (a, id, nom, on) => `<button class="tf-rec" data-rg="${a}" data-id="${esc(id)}" aria-pressed="${on}" aria-label="Mettre ${quand} : ${esc(nom)}">${svg(on ? IC.check : IC.plus, 22)}</button>`;
 const row = ({ d, no }) => `<li><button data-rg="voir" data-id="${esc(d.id)}" class="${cur?.id === d.id ? 'on' : ''}" aria-label="Voir la recette : ${esc(d.nom)}">${th(d)}<span class="grow"><b>${esc(d.nom)}${coeur(enNos(d))}</b><small class="mut">${d.kcal} kcal · ${d.p} g de protéines${d.min ? ` · ${d.min} min` : ''}</small>${vHint(d)}${placardBadge(d)}${no.length ? `<small class="tf-no">Ne convient pas à ${esc(no.join(', '))}</small>` : ''}</span></button>${plus('set', d.id, d.nom, cur?.id === d.id)}</li>`;
 const rowPub = c => { const d = pubPlat(c), no = refus(d, who); return `<li><button data-rp="pfiche" data-id="${esc(c.id)}" aria-label="Voir la recette : ${esc(c.nom)}">${th(d)}<span class="grow"><b>${esc(c.nom)}${coeur(c.added || c.mine)}</b><small class="mut">${c.auteur_nom ? `par ${esc(c.auteur_nom)} · ` : ''}${d.kcal} kcal · ${d.p} g de protéines</small>${placardBadge(d)}${no.length ? `<small class="tf-no">Ne convient pas à ${esc(no.join(', '))}</small>` : ''}</span></button>${plus('setpub', c.id, c.nom, false)}</li>`; };
 const bloc = (t, L, fn) => L.length ? `${t ? `<h4 class="tf-lab">${t}</h4>` : ''}<ul class="tf-lib">${L.map(fn).join('')}</ul>` : '', vide = t => `<p class="mut" role="status">${t}</p>`;
 const suite = L => q || GS.e || GS.all || L.length <= 10 ? bloc('De l’app', L, row) : bloc('Suggestions', L.slice(0, 10), row) + `<button class="big" data-rg="gsall">Voir tous les plats (${L.length})</button>`;
 let res;
 if (f === 'livre') res = bloc('', tri(avec(allPlats().filter(enNos))), row) || (q ? '' : window.MASC?.cherche() || '') + vide(q ? 'Aucune recette de ton livre ne correspond.' : `Ton livre est vide : il réunit les plats que tu crées et ceux que tu ajoutes depuis Découvrir ou ${GENS.les}.`);
 else if (f === 'app') res = bloc('', tri(avec(PLATS.map(echange))), row) || vide('Aucun plat trouvé.');
 else if (f === 'stock') res = bloc('', avec(ideesPlacard().map(x => x.d)), row) || vide('Aucune idée pour l’instant : note ce que tu as dans Courses, onglet Placard.');
 else if (f === 'comm') res = GS.err ? `<p class="tf-tkerr" role="alert">${esc(GS.err)}</p>` : !GS.L ? vide('Chargement…') : bloc('', pubs(GS.L), rowPub) || vide('Aucune recette ne correspond.');
 else { const all = avec(allPlats()); res = bloc(`${svg(IC.heart, 14)} Mon livre`, all.filter(x => enNos(x.d)), row) + bloc(GENS.les, rtPlus() ? pubs(pubNeuves(GS.L, q)) : [], rowPub) + suite(tri(all.filter(x => !enNos(x.d)))) || vide('Aucun plat trouvé.'); }
 if (!res.includes('data-rg="set') && !(f === 'comm' && (!GS.L || GS.err))) res += creerBtn(q);
 if (GS.v) { const b = byId(GS.v); if (b?.vf) {
  s.innerHTML = `<div class="mx-top"><div class="row"><button class="tf-x" data-rg="vback" aria-label="Retour aux plats">${svg(IC.back)}</button><h3 class="grow" id="rpmt" style="margin:0">Quelle viande ?</h3></div><p class="mut" style="margin:4px 0 0">${esc(b.nom)} · ${J7[i].toLowerCase()} ${midi ? 'midi' : 'soir'}</p></div>
  <ul class="tf-lib tf-vch">${b.vopts.map(o => variante(b, o)).filter(Boolean).map(d => { const no = refus(d, who); return `<li><button data-rg="set" data-id="${esc(d.id)}" class="${cur?.id === d.id ? 'on' : ''}">${th(d)}<span class="grow"><b>${esc(VOPT[d.vf][d.v].c)}</b><small class="mut">${esc(d.nom)}<br>${d.kcal} kcal · ${d.p} g de protéines</small>${placardBadge(d)}${no.length ? `<small class="tf-no">Ne convient pas à ${esc(no.join(', '))}</small>` : ''}</span></button></li>`; }).join('')}</ul>`;
  return; } GS.v = ''; }
 s.innerHTML = `<div class="mx-top"><div class="row"><h3 class="grow" id="rpmt" style="margin:0">${J7[i]} ${midi ? 'midi' : 'soir'}</h3><button class="tf-x" data-rp="close" aria-label="Fermer">${svg(IC.x)}</button></div></div>
  ${cur ? `<div class="tf-gcur">${th(cur)}<span class="grow"><b>${esc(cur.nom)}</b><small class="mut">${cur.kcal} kcal la portion</small></span>${cur.vf ? `<button class="s" data-rg="vch" data-id="${esc(cur.id)}">Viande</button>` : ''}<button class="s" data-rg="rec" data-id="${esc(cur.id)}">Recette</button><button class="s" data-rg="clr">Retirer</button></div>` : ''}
  ${nx ? `<label class="tf-g2"><input type="checkbox" data-rg="two"${GS.two ? ' checked' : ''}><span><b>Placer aussi ${J7[i + 1].toLowerCase()} midi</b><small>Cuisiné une fois, mangé ${J7[i].toLowerCase()} et ${J7[i + 1].toLowerCase()} midi. Décoche pour ${J7[i].toLowerCase()} seulement.</small></span></label>` : ''}
  <div class="tf-srow"><div class="tf-isw">${svg(IC.search || IC.plus, 18)}<input id="rggq" data-rgi="q" type="search" value="${esc(GS.q)}" placeholder="Chercher un plat : pizza, poulet…" autocomplete="off" enterkeyhint="search" aria-label="Chercher un plat"></div>${plusF('data-rg="gsfo"', GS.fo, f !== 'tout' || !!GS.e)}</div>
  <div class="tf-fpan"${GS.fo ? '' : ' hidden'}><div class="chips tf-rtch" role="group" aria-label="Où chercher">${RTF().filter(x => x[0] !== 'desserts' && x[0] !== 'facile').map(([v, l]) => `<button data-rg="gsf" data-v="${v}" class="${f === v ? 'on' : ''}" aria-pressed="${f === v}">${l}</button>`).join('')}</div>${envies(GS.e, 'gse')}</div>
  <div class="tf-gres">${res}</div>`;
}
/* Redessine la feuille en gardant la recherche et la position dans la liste */
function slotDraw() { if (GS?.voir) return; const s = $('#rpm .sheet'), y = s?.scrollTop || 0, n = $('#rggq'), foc = !!n && document.activeElement === n, p = foc ? n.selectionStart : 0; slotSheet(); if (s) s.scrollTop = y; if (foc) { const x = $('#rggq'); x?.focus(); try { x?.setSelectionRange(p, p); } catch {} } }
async function slotLoad() {
 const g = GS; if (!g || !rtPlus()) { if (g?.f === 'comm') { g.err = 'Connecte-toi pour voir les recettes des autres.'; slotDraw(); } return; }
 const n = g.seq = (g.seq || 0) + 1; let L = null, err = '';
 try { L = await pubCherche(g.q); } catch (e) { err = 'Impossible de charger pour le moment. Vérifie ta connexion.'; }
 if (GS !== g || g.seq !== n) return; g.L = L; g.err = err; slotDraw();
}
/* Met un plat dans le créneau ouvert (et le lendemain midi si la case est cochée) */
function slotSet(id) {
 const pl = plan(), g = { ...pl.g }, k = GS.k, i = +k[1], d = byId(id), two = GS.two && (GS.twoChoisi || courant(d)) && k[0] === 'l' && i < 6; g[k] = id; if (two) g['l' + (i + 1)] = id;
 GS = null; closePick(); setG(g, `${d?.nom || 'Plat'} : ${J7[i].toLowerCase()} ${k[0] === 'l' ? 'midi' : 'soir'}${two ? ` et ${J7[i + 1].toLowerCase()} midi` : ''}`, pl.g);
}
/* Recette d'un Toqui : elle entre d'abord dans le livre, puis dans le créneau */
async function slotPub(id) {
 const g = GS, c = g?.L?.find(z => z.id === id); if (!c || g.busy) return;
 const deja = Object.keys(S().mxpl || {}).find(n => S().mxpl[n]?.de === id) || (c.mine && mesPlats().find(d => d.nom === c.nom)?.mine); if (deja) return slotSet('u' + deja);
 g.busy = true; let nid; try { nid = await pubPrend(id, c); } catch (e) { MM()?.toast?.('Ajout impossible, vérifie ta connexion'); } g.busy = false;
 if (nid && GS === g) slotSet('u' + nid);
}
const gList = (L1, L2, row, t1, q) => `<h4 class="tf-lab">${svg(IC.heart, 14)} ${t1}</h4>${L1.length ? `<ul class="tf-lib">${L1.map(row).join('')}</ul>` : `<p class="mut" style="font-size:var(--t-s);margin:0">${q ? 'Aucune recette de ton livre ne correspond.' : 'Ton livre est vide. Touche « Mon livre » sur l’écran Repas pour cocher les plats que vous faites souvent.'}</p>`}
  <h4 class="tf-lab">${q ? 'Autres plats' : 'Toutes les idées'}</h4>${L2.length ? `<ul class="tf-lib">${L2.map(row).join('')}</ul>` : '<p class="mut" style="font-size:var(--t-s);margin:0">Aucun plat trouvé.</p>'}`;
function openNos() { NR = { q: '' }; if (!$('#rpm')) rgOpen(); nosSheet(); $('#rpm [data-rp=close]')?.focus(); }
function nosSheet() {
 const s = $('#rpm .sheet'); if (!s || !NR) return;
 const all = allPlats().filter(trouve(NR.q)), L1 = all.filter(enNos), L2 = all.filter(d => !enNos(d)).sort((a, b) => b.tags.includes('maison') - a.tags.includes('maison'));
 const row = d => { const on = enNos(d); return `<li><button data-rg="nr" data-id="${esc(d.id)}" class="${on ? 'on' : ''}" aria-pressed="${on}">${th(d)}<span class="grow"><b>${esc(d.nom)}</b><small class="mut">${d.kcal} kcal · ${d.p} g de protéines${d.mine ? ' · notre plat' : ''}</small></span><span class="tf-heart${on ? ' on' : ''}" aria-hidden="true">${svg(IC.heart, 20)}</span></button></li>`; };
 s.innerHTML = `<div class="mx-top"><div class="row"><h3 class="grow" id="rpmt" style="margin:0">Mon livre</h3><button class="tf-x" data-rp="close" aria-label="Fermer">${svg(IC.x)}</button></div>
  <p class="mut" style="margin:4px 0 0;font-size:var(--t-s)">Les plats que vous faites souvent. Ils passent en premier quand tu remplis la semaine. ${L1.length && !NR.q ? `${L1.length} pour l’instant.` : ''}</p>
  <div class="tf-isw">${svg(IC.search || IC.plus, 18)}<input id="rgnq" data-rgi="nq" type="search" value="${esc(NR.q)}" placeholder="Chercher : croque, carbonara, pilons…" autocomplete="off" enterkeyhint="search" aria-label="Chercher un plat"></div></div>
  <div class="tf-gres">${gList(L1.map(d => d), L2, row, 'Mon livre', NR.q)}
  ${!all.length ? creerBtn(NR.q) : ''}<button class="opt ux-opt tf-addpl" data-rg="nosadd" style="margin-top:12px"><span class="oi">${svg(IC.plus)}</span><span class="grow"><b>Un plat qui n’est pas dans la liste ?</b><small>Crée-le à la main ou depuis un lien : il arrive dans ton livre</small></span></button></div>`;
}
function setG(g, msg, avant) {
 const pl = plan(), d = [...new Set(GK.map(k => g[k]).filter(Boolean))];
 /* gratuit : la limite de plats vaut aussi pour le planning (annuler, sans message, reste permis) */
 if (msg && window.AB && d.some(x => !pl.d.includes(x)) && !AB.gate('plats', d.length)) return;
 MM()?.setMany?.({ [`mxmp.${pl.wk}`]: { ...(S().mxmp?.[pl.wk] || {}), who: pl.who, g, d, k: pl.k.filter(x => d.includes(x)) } });
 if (msg) MM()?.toast?.(msg, avant ? { label: 'Annuler', fn: () => setG(avant) } : undefined);
}
function remplir() {
 const pl = plan(), g = { ...pl.g }, ok = d => courant(d) && !refus(d, pl.who).length, mix = L => L.map(d => [Math.random(), d]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
 let pool = allPlats().filter(d => enNos(d) && ok(d)); const nos = pool.length >= 3; if (!nos) pool = allPlats().filter(d => ok(d) && d.tags.includes('maison'));
 if (!pool.length) pool = allPlats().filter(ok);
 const leg = d => d.tags.includes('soir') || d.tags.includes('rapide');
 let S1 = mix(pool.filter(leg)), M1 = mix(pool.filter(d => !leg(d))); if (!S1.length) S1 = mix(pool); if (!M1.length) M1 = mix(pool);
 if (window.AB && !AB.can()) { /* gratuit : la semaine se remplit avec les plats autorisés */
  const keep = [...new Set(Object.values(g))].map(byId).filter(Boolean);
  for (const d of [...M1, ...S1]) if (keep.length < AB.LIMITS.plats && !keep.includes(d)) keep.push(d);
  M1 = S1 = keep;
 }
 const used = new Set(Object.values(g)), next = (L, j = 0) => { const x = L.find(d => !used.has(d.id)) || L[j % L.length]; used.add(x.id); return x.id; };
 let n = 0;
 const debut = pl.wk === lundi() ? (new Date().getDay() + 6) % 7 : 0; /* les jours passés restent vides : rien à acheter pour eux */
 for (let i = debut; i < 7; i++) { if (!g['l' + i]) { const id = next(M1, i); g['l' + i] = id; n++; if (i < 6 && !g['l' + (i + 1)]) { g['l' + (i + 1)] = id; n++; i++; } } }
 for (let i = debut; i < 7; i++) if (!g['d' + i]) { g['d' + i] = next(S1, i); n++; }
 if (!n) return MM()?.toast?.('La semaine est déjà complète');
 setG(g, `${n} repas ajoutés${nos ? ' avec les plats de ton livre' : ''} : touche un repas pour le changer`, pl.g);
}
document.addEventListener('click', e => {
 const b = e.target.closest('[data-rg]'); if (!b) return;
 const a = b.dataset.rg, m = MM();
 if (a === 'org') { const v = b.dataset.v === 'grille' ? 'grille' : 'prep', avant = S().mxorg?.m; m?.setMany?.({ 'mxorg.m': v }); m?.rerender?.(); m?.toast?.(v === 'grille' ? 'Planning midi et soir : touche un repas pour y mettre un plat' : 'Meal prep : choisis tes plats, l’app les répartit', { label: 'Annuler', fn: () => { m?.setMany?.({ 'mxorg.m': avant }); m?.rerender?.(); } }); }
 else if (a === 'slot') openSlot(b.dataset.k);
 else if (a === 'note') openNote(b.dataset.d);
 else if (a === 'noteok') garderNote(b.dataset.d, $('#rgnote')?.value);
 else if (a === 'notex') garderNote(b.dataset.d, '');
 else if (a === 'cuisem') { const pl = plan(); CS = new Set(pl.d.filter(id => !pl.k.includes(id))); if (!$('#rpm')) rgOpen(); cuisSheet(); $('#rpm [data-rp=close]')?.focus(); }
 else if (a === 'cuistog' && CS) { const id = b.dataset.id; CS.has(id) ? CS.delete(id) : CS.add(id); cuisSheet(); $(`#rpm [data-rg=cuistog][data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); }
 else if (a === 'cuisgo' && CS) { if (window.AB && !AB.gate('cuisson')) return; const ids = plan().d.filter(id => CS.has(id)); CS = null; closePick(); window.UX?.cook?.(ids); }
 else if (a === 'cuisfait' && CS) { const ids = [...CS]; CS = null; closePick(); cuisinerTout(ids); m?.rerender?.(); }
 else if (a === 'two') { if (GS) { GS.two = b.checked; GS.twoChoisi = true; } }
 else if (a === 'set' && GS) { let id = b.dataset.id; const d = byId(id); if (d?.vf && !GS.v && id === baseOf(id)) id = vDefaut(d, plan().who).id; slotSet(id); }
 else if (a === 'voir' && GS) { const d = byId(b.dataset.id); if (!d) return; const s = $('#rpm .sheet'); GS.y = s?.scrollTop || 0; GS.voir = d.id;
  REC = { id: d.vf && d.id === baseOf(d.id) ? vDefaut(d, plan().who).id : d.id, from: 'slot' }; recette(); if (s) s.scrollTop = 0; $('#rpm [data-rg=rgback]')?.focus(); }
 else if (a === 'rgback' && GS) { const id = GS.voir; GS.voir = ''; REC = null; slotSheet(); const s = $('#rpm .sheet'); if (s) s.scrollTop = GS.y || 0; $(`#rpm [data-rg=voir][data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); }
 else if (a === 'mettre' && GS) { REC = null; slotSet(b.dataset.id); }
 else if (a === 'vch' && GS) { GS.v = b.dataset.id; slotSheet(); $('#rpm .sheet').scrollTop = 0; $('#rpm [data-rg=vback]')?.focus(); }
 else if (a === 'vback' && GS) { GS.v = ''; slotSheet(); const s = $('#rpm .sheet'); if (s) s.scrollTop = GS.y || 0; }
 else if (a === 'setpub' && GS) slotPub(b.dataset.id);
 else if (a === 'gsall' && GS) { GS.all = true; slotDraw(); }
 else if (a === 'gsfo' && GS) { GS.fo = !GS.fo; slotDraw(); $('#rpm [data-rg=gsfo]')?.focus(); }
 else if (a === 'gsf' && GS) { const v = b.dataset.v; GS.f = v; slotSheet(); const s = $('#rpm .sheet'); if (s) s.scrollTop = 0; $(`#rpm [data-rg=gsf][data-v=${v}]`)?.focus(); if (v === 'comm' && !GS.L) slotLoad(); }
 else if (a === 'clr' && GS) { const pl = plan(), g = { ...pl.g }, k = GS.k, i = +k[1], id = g[k]; delete g[k]; if (k[0] === 'l' && GS.two && i < 6 && g['l' + (i + 1)] === id) delete g['l' + (i + 1)]; GS = null; closePick(); setG(g, 'Repas retiré', pl.g); }
 else if (a === 'rec') { const id = b.dataset.id; GS = null; closePick(); openRec(id, 'view'); }
 else if (a === 'gclr') { const pl = plan(), g = { ...pl.g }, k = b.dataset.k, i = +k[1], id = g[k]; delete g[k]; if (k[0] === 'l' && i < 6 && g['l' + (i + 1)] === id && g['l' + i] === undefined) delete g['l' + (i + 1)]; setG(g, 'Repas retiré', pl.g); }
 else if (a === 'rtab') { RT.tab = b.dataset.v === 'rec' ? 'rec' : 'plan'; RT.n = 40; m?.rerender?.(); window.scrollTo?.({ top: 0 }); if (RT.tab === 'rec' && !RT.L) rtLoad(); }
 else if (a === 'rte') { RT.e = RT.e === b.dataset.v ? '' : b.dataset.v; RT.n = 40; m?.rerender?.(); }
 else if (a === 'gse' && GS) { GS.e = GS.e === b.dataset.v ? '' : b.dataset.v; slotSheet(); const s = $('#rpm .sheet'); if (s) s.scrollTop = 0; $(`#rpm [data-rg=gse][data-v=${b.dataset.v}]`)?.focus(); }
 else if (a === 'rtfo') { RT.fo = !RT.fo; m?.rerender?.(); }
 else if (a === 'rtf') { const v = b.dataset.v; RT.f = v; RT.n = 40; if (v === 'comm') rtLoad(); else m?.rerender?.(); }
 else if (a === 'rtmore') { RT.n += 40; m?.rerender?.(); }
 else if (a === 'mnu' && byId(b.dataset.id)?.dz) { const wk = plan().wk, L = petitsSem(wk), id = b.dataset.id; if (L.includes(id)) return m?.toast?.('Déjà dans ta semaine'); m?.setMany?.({ [`mxpx.${wk}`]: [...L, id] }); m?.toast?.('Ajouté à ta semaine'); }
 else if (a === 'mnu') { const pl = plan(), t = ymd(new Date()), i0 = Math.max(0, Math.min(6, Math.round((new Date(t + 'T12:00') - new Date(pl.wk + 'T12:00')) / 864e5))); MN = { id: b.dataset.id, i: i0, m: 'd' }; if (!$('#rpm')) rgOpen(); menuSheet(); }
 else if (a === 'mnd' && MN) { MN.i = +b.dataset.v; menuSheet(); }
 else if (a === 'mnm' && MN) { MN.m = b.dataset.v; menuSheet(); }
 else if (a === 'mnok' && MN) { const pl = plan(), g = { ...pl.g }, d = byId(MN.id), k = MN.m + MN.i; g[k] = MN.id; MN = null; closePick(); setG(g, `${d?.nom || 'Plat'} : ${J7[+k[1]].toLowerCase()} ${k[0] === 'l' ? 'midi' : 'soir'}`, pl.g); }
 else if (a === 'fill') remplir();
 else if (a === 'vider') { const pl = plan(); setG({}, 'Semaine effacée', pl.g); }
 else if (a === 'nos') openNos();
 else if (a === 'livre') { const d = byId(b.dataset.id); if (!d) return; const on = enNos(d); m?.setMany?.({ [`mxnr.${nosKey(d)}`]: on ? 0 : 1 }); rtDraw(); m?.toast?.(on ? `Retiré de ton livre : ${d.nom}` : `Ajouté à ton livre : ${d.nom}`); }
 else if (a === 'nr') { const d = byId(b.dataset.id); if (!d) return; if (d.mine) return m?.toast?.('Tes plats créés restent dans ton livre'); const on = enNos(d), y = $('#rpm .sheet')?.scrollTop; m?.setMany?.({ [`mxnr.${nosKey(d)}`]: on ? 0 : 1 }); nosSheet(); const s2 = $('#rpm .sheet'); if (s2) s2.scrollTop = y; $(`#rpm [data-rg=nr][data-id="${CSS.escape(d.id)}"]`)?.focus(); m?.toast?.(on ? `Retiré de ton livre : ${d.nom}` : `Ajouté à ton livre : ${d.nom}`); }
 else if (a === 'fav') { const d = byId(b.dataset.id); if (!d) return; if (d.mine) return m?.toast?.('Tes plats créés sont toujours dans ton livre'); const on = enNos(d); m?.setMany?.({ [`mxnr.${nosKey(d)}`]: on ? 0 : 1 }); recette(); $('#rpm [data-rg=fav]')?.focus(); m?.toast?.(on ? 'Retiré de tes favoris' : 'Ajouté à tes favoris (Mon livre)'); }
 else if (a === 'qcrs') { const d = byId(b.dataset.id); if (d) rCourses(d); }
 else if (a === 'qshare') { const d = byId(b.dataset.id); if (d) rShare1(d); }
 else if (a === 'qplan') { const d = byId(b.dataset.id); if (!d) return; const redraw = () => { recette(); $('#rpm [data-rg=qplan]')?.focus(); };
  if (d.dz) { const wk = plan().wk, L = petitsSem(wk); if (L.includes(d.id)) return m?.toast?.('Déjà dans ta semaine'); m?.setMany?.({ [`mxpx.${wk}`]: [...L, d.id] }); m?.toast?.('Ajouté à ta semaine'); redraw(); }
  else if (REC?.from === 'pick') { if (SEL.includes(d.id)) SEL = SEL.filter(x => x !== d.id); else if (!window.AB || AB.gate('plats', SEL.length + 1)) SEL.push(d.id); else return; redraw(); }
  else if (orgG()) { const pl = plan(), i0 = Math.max(0, Math.min(6, Math.round((new Date(ymd(new Date()) + 'T12:00') - new Date(pl.wk + 'T12:00')) / 864e5))); MN = { id: d.id, i: i0, m: 'd' }; menuSheet(); $('#rpm [data-rg=mnok]')?.focus(); }
  else { const pl = plan(); if (pl.d.includes(d.id)) return m?.toast?.('Déjà dans ta semaine'); if (window.AB && !AB.gate('plats', pl.d.length + 1)) return; setPlan({ d: [...pl.d, d.id] }); m?.toast?.('Ajouté à ta semaine · liste de courses à jour'); redraw(); } }
 else if (a === 'nostog') { const d = byId(b.dataset.id); if (!d) return; const on = enNos(d); m?.setMany?.({ [`mxnr.${nosKey(d)}`]: on ? 0 : 1 }); recette(); $('#rpm [data-rg=nostog]')?.focus(); }
 else if (a === 'creer') creerDepuis();
 else if (a === 'nvr') { closePick(); openPick(); ADD = 'livre'; IMP = null; ICAT = null; window.MX?.xtLoad?.(); OFFR = null; NEW = { nom: '', rows: [], q: '', retour: () => closePick() }; sheetNew(); $('#rpnom')?.focus(); }
 else if (a === 'nosadd') { NR = null; closePick(); openPick(); ADD = 'livre'; NEW = null; IMP = null; sheetAdd(); $('#rpm [data-rp=new]')?.focus(); }
});
document.addEventListener('input', e => {
 const k = e.target.dataset?.rgi; if (!k) return;
 const pos = e.target.selectionStart;
 if (k === 'q' && GS) { GS.q = e.target.value.slice(0, 40); slotSheet(); clearTimeout(gsTm); gsTm = setTimeout(slotLoad, 450); }
 else if (k === 'nq' && NR) { NR.q = e.target.value; nosSheet(); }
 else return;
 const i = $(k === 'q' ? '#rggq' : '#rgnq'); i?.focus(); try { i?.setSelectionRange(pos, pos); } catch {}
});

/* ---------- Photo d'un plat et recettes publiques (serveur : server/supabase/recettes_publiques.sql) ---------- */
const pseudoGet = () => { const me = window.MX?.me?.(); return String(S().mxp?.[me]?.pseudo || localStorage.getItem('tf_pseudo_ok') || ''); };
const pseudoOk = v => String(v || '').trim().replace(/[^\p{L}\p{N}_.\- ]/gu, '').slice(0, 20).trim();
const pseudoSave = v => { const me = window.MX?.me?.(), p = pseudoOk(v); if (me && p.length >= 3) MM()?.setMany?.({ [`mxp.${me}.pseudo`]: p }); return p.length >= 3 ? p : ''; };
/* Une photo venue d'ailleurs n'est affichée que si c'est une vraie image JPEG entière : rien ne peut être collé derrière */
function jpg(x) { return typeof x === 'string' && x.length <= 4e5 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(x); }
const pubRpc = async (f, b) => { const fn = MM()?.fn; if (!fn) throw new Error('hors ligne'); const r = await fetch(`${fn.url}/rest/v1/rpc/${f}`, { method: 'POST', headers: { apikey: fn.key, Authorization: 'Bearer ' + await fn.token(), 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); if (!r.ok) throw new Error((await r.text()).slice(0, 120)); const t = await r.text(); return t ? JSON.parse(t) : null; };
/* Photo réduite (320×240, JPEG léger) : gardée dans le plat, envoyée au public seulement si la recette est partagée */
function photoSmall(file) {
 return new Promise((ok, ko) => { const u = URL.createObjectURL(file), im = new Image();
  im.onload = () => { const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d'), r = Math.max(320 / im.width, 240 / im.height), w = im.width * r, h = im.height * r;
   g.drawImage(im, (320 - w) / 2, (240 - h) / 2, w, h); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.6)); };
  im.onerror = () => { URL.revokeObjectURL(u); ko(new Error('image')); }; im.src = u; });
}
document.addEventListener('change', async e => {
 if (e.target.id !== 'rpnph' || !NEW || !e.target.files?.[0]) return;
 try { NEW.ph = await photoSmall(e.target.files[0]); sheetNew(); } catch (er) { MM()?.toast?.('Photo illisible, essaie-en une autre'); }
});
const pubData = x => JSON.parse(JSON.stringify({ ing: x.ing, et: x.et, nut: x.nut, mac: x.mac, min: x.min }));
async function pubAfter(id, N, pubId) {
 if (!N?.pub || !MM()?.fn) return;
 try { const x = S().mxpl?.[id] || {}, pre = pseudoGet(), a = { p_nom: N.nom.trim(), p_data: pubData(x), p_photo: N.ph || null, ...(pubId ? { p_id: pubId } : {}) }; if (window.PROPRE && !window.PROPRE(a.p_nom, pre || '', JSON.stringify(a.p_data))) return MM()?.toast?.('Plat enregistré, mais pas partagé : retire l’insulte du texte'); let uid; try { uid = await pubRpc('tf_pub_publier2', { ...a, p_auteur: pre || null }); } catch (e2) { uid = await pubRpc('tf_pub_publier', a); }
  MM()?.setMany?.({ [`mxpl.${id}.pub`]: uid }); MM()?.toast?.(pubId ? 'Version publique mise à jour' : 'Recette partagée avec les autres'); }
 catch (er) { MM()?.toast?.('Plat enregistré, mais le partage n’a pas marché : ' + (/trop/.test(er.message) ? '20 recettes publiques au maximum' : 'vérifie ta connexion')); }
}
let COMM = { q: '', tri: 'top', per: 'sem', L: null, err: '', rep: null };
function openComm() { DEC = null; if (!$('#rpm')) document.body.insertAdjacentHTML('beforeend', `<div id="rpm" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rpmt"></div></div>`); COMM = { q: '', tri: 'top', per: 'sem', L: null, err: '', rep: null }; sheetComm(); loadComm(); }
async function loadComm() {
 COMM.L = null; COMM.err = ''; COMM.prec = null; sheetComm();
 const arg = { p_q: COMM.q, p_tri: COMM.tri, p_periode: COMM.per, p_lim: 30 };
 try { try { COMM.L = await pubRpc('tf_pub_liste3', arg) || []; COMM.simple = false; if (COMM.per === 'sem' && !COMM.q) COMM.prec = (await pubRpc('tf_pub_liste3', { ...arg, p_periode: 'prec', p_tri: 'top', p_lim: 1 }).catch(() => []))?.[0] || null; }
  catch (e1) { try { COMM.L = await pubRpc('tf_pub_liste2', { p_q: COMM.q, p_tri: COMM.tri, p_periode: COMM.per, p_lim: 30 }) || []; } catch (e2) { COMM.L = (await pubRpc('tf_pub_liste', { p_q: COMM.q, p_tri: COMM.tri, p_lim: 30 }) || []).map(c => ({ ...c, n_per: c.n_ajouts })); COMM.simple = true; } } }
 catch (er) { COMM.err = 'Impossible de charger pour le moment. Vérifie ta connexion.'; }
 sheetComm();
}
function regNut(x) { for (const n in x.nut || {}) if (!ING[n] && Array.isArray(x.nut[n])) ING[n] = x.nut[n]; for (const n in x.mac || {}) if (!EXT[n] && ING[n] && Array.isArray(x.mac[n])) EXT[n] = [n, ING[n][0], ING[n][1], ...x.mac[n]]; }
function sheetComm() {
 const s = $('#rpm .sheet'); if (!s) return;
 const card = (c, i) => { const x = c.data || {}; regNut(x); const d = mkPlat('c' + c.id, c.nom, autoTags(x.ing || {}), +x.min || 0, x.ing || {});
  const vis = jpg(c.photo) ? `<span class="tf-gv tf-viz tf-art" data-viz="viande" aria-hidden="true"><img class="tf-gph" src="${c.photo}" alt=""></span>` : thBig(d);
  return `<div class="tf-gc tf-cc tf-ouvre" data-rp="pfiche" data-id="${c.id}">${COMM.tri === 'top' && i < 3 && c.n_per > 0 ? `<span class="tf-rk r${i + 1}" aria-label="Place ${i + 1}">${i + 1}</span>` : ''}${vis}<span class="tf-gt"><b>${titreR(c)}</b>${c.auteur_nom ? `<small class="mut">par ${c.auteur ? `<button class="tf-aut" data-rp="pfview" data-u="${esc(c.auteur)}">${esc(c.auteur_nom)}</button>` : esc(c.auteur_nom)}</small>` : ''}<small>${d.kcal} kcal · ${d.p} g prot.</small><small>${c.n_per} personne${c.n_per > 1 ? 's' : ''} l’${c.n_per > 1 ? 'ont' : 'a'} ajoutée${c.n_per > 1 ? 's' : ''}${COMM.per === 'sem' && !COMM.simple ? ' cette semaine' : COMM.per === 'mois' && !COMM.simple ? ' ce mois-ci' : ''}</small></span>
   <div class="tf-ccb">${c.mine ? `<button class="s" data-rp="cret" data-id="${c.id}">Retirer du public</button>` : `<button class="p" data-rp="cadd" data-id="${c.id}" ${c.added ? 'disabled' : ''}>${c.added ? 'Ajoutée ✓' : 'Ajouter'}</button><button class="tf-implnk" data-rp="crep" data-id="${c.id}" aria-expanded="${COMM.rep === c.id}">Signaler</button>`}</div>
   ${COMM.rep === c.id ? `<div class="tf-crm" role="group" aria-label="Motif du signalement"><small class="mut">Pourquoi signaler cette recette ?</small>${[['inapproprie', 'Contenu choquant'], ['spam', 'Publicité ou spam'], ['faux', 'Photo ou recette fausse']].map(([k, l]) => `<button class="tf-chip" data-rp="crepm" data-id="${c.id}" data-v="${k}">${l}</button>`).join('')}</div>` : ''}</div>`; };
 s.innerHTML = `<div class="mx-top"><div class="row"><h3 class="grow" id="rpmt" style="margin:0">${GENS.les}</h3><button class="tf-x" data-rp="back" aria-label="Retour">${svg(IC.x)}</button></div></div>
    <div class="tf-srch">${svg(IC.search, 18)}<input id="rpcq" type="search" placeholder="Chercher une recette" value="${esc(COMM.q)}" autocomplete="off" aria-label="Chercher une recette"></div>
  <div class="seg tf-cseg" role="group" aria-label="Classement">${(COMM.simple ? [['tout', 'Classement'], ['new', 'Récentes']] : [['sem', 'Cette semaine'], ['mois', 'Ce mois'], ['tout', 'Total'], ['new', 'Récentes']]).map(([k, l]) => { const on = k === 'new' ? COMM.tri === 'new' : COMM.tri === 'top' && COMM.per === k; return `<button data-rp="cper" data-v="${k}" class="${on ? 'on' : ''}" aria-pressed="${on}">${l}</button>`; }).join('')}</div>
  ${COMM.tri === 'top' && window.MASC && (COMM.L?.[0]?.n_per > 0 || (COMM.per === 'sem' && COMM.prec?.n_per > 0)) ? (() => { const w = COMM.L?.[0]?.n_per > 0 ? COMM.L[0] : COMM.prec, lab = w === COMM.prec && COMM.per === 'sem' && !(COMM.L?.[0]?.n_per > 0) ? 'Gagnant de la semaine dernière' : { sem: 'En tête cette semaine', mois: 'Top du mois', tout: 'Top de tous les temps' }[COMM.per] || 'Top'; return `<div class="tf-podt"><span class="tf-podm" aria-hidden="true">${window.MASC.pose('toqui', 'victoire', { acc: 'toquedor' }, 84)}</span><p><b>${lab}</b><br><span class="mut">Bravo à ${esc(w.auteur_nom || 'l’auteur')} pour « ${esc(w.nom)} »</span></p></div>`; })() : ''}
  ${COMM.err ? `<p class="tf-tkerr" role="alert">${COMM.err}</p>` : COMM.L === null ? '<p class="mut" role="status">Chargement…</p>' : COMM.L.length ? `<div class="tf-grid">${COMM.L.map(card).join('')}</div>` : '<p class="mut">Aucune recette partagée pour le moment. Sois le premier : crée un plat et coche « Partager cette recette ».</p>'}
  <button class="tf-implnk" data-rp="dec">Découvrir : recettes et séances</button>
  <button class="tf-implnk" data-rp="pfedit">Mon profil public (pseudo, bio, réseaux)</button>
  <p class="mut" style="margin:14px 0 0;font-size:var(--t-xs)">Recettes partagées par des utilisateurs : si l’une te semble choquante ou fausse, touche « Signaler » (3 signalements la masquent). Une question : toqueforme@gmail.com.</p>`;
}
document.addEventListener('change', e => { if (e.target.id === 'rpps2') { const p = pseudoSave(e.target.value); MM()?.toast?.(p ? `Pseudo enregistré : ${p}` : 'Un pseudo fait 3 caractères au moins'); } });
document.addEventListener('input', e => { if (e.target.id !== 'rpq') return; QS = e.target.value.slice(0, 40); const p = e.target.selectionStart; sheet(); const n = document.getElementById('rpq'); if (n) { n.focus(); n.setSelectionRange(p, p); } });
document.addEventListener('keydown', e => { if (e.target.id === 'rpps2' && e.key === 'Enter') { const p = pseudoSave(e.target.value); MM()?.toast?.(p ? `Pseudo enregistré : ${p}` : 'Un pseudo fait 3 caractères au moins'); }
 if (e.target.id === 'rpcq' && e.key === 'Enter') { COMM.q = e.target.value.trim().slice(0, 40); loadComm(); } });
/* Copie une recette partagée dans le livre du foyer ; rend son identifiant */
async function pubPrend(id, c) {
 const x = await pubRpc('tf_pub_ajouter', { p_id: id }), nid = Date.now().toString(36);
 MM()?.setMany?.({ [`mxpl.${nid}`]: JSON.parse(JSON.stringify({ nom: c?.nom || 'Recette partagée', ing: x.ing, et: x.et, nut: x.nut, mac: x.mac, min: x.min, ph: c?.photo || undefined, src: 'Recette d’un autre utilisateur', de: id })) });
 if (c) { c.added = true; c.n_ajouts++; } return nid;
}
async function cAdd(id) {
 try { const c = COMM.L?.find(z => z.id === id) || RT.L?.find(z => z.id === id) || DEC?.L?.find(z => z.id === id) || PF?.recettes?.find(z => z.id === id) || FI?.c; await pubPrend(id, c);
  if (FI?.c.id === id) { FI.c.added = true; fiche(); $('#rpf [data-rp=pfx]')?.focus(); }
  if (PF?.mode === 'view') sheetProf(); else if (DEC) sheetDec(); else if ($('#rpm')) sheetComm(); else MM()?.rerender?.(); MM()?.toast?.('Ajoutée à ton livre de recettes'); }
 catch (er) { MM()?.toast?.('Ajout impossible, vérifie ta connexion'); }
}
/* ---------- Recette partagée : ingrédients et étapes, par-dessus la liste (qui ne bouge pas) ---------- */
const titreR = c => `<button class="tf-titre" data-rp="pfiche" data-id="${c.id}" aria-label="Voir la recette : ${esc(c.nom)}">${esc(c.nom)}</button>`;
let FI = null;
const pubTrouve = id => { for (const [L, qui] of [[DEC?.L], [DEC?.fil], [COMM.L], [RT.L], [GS?.L], [PF?.recettes, PF]]) { const c = L?.find(z => z.id === id && z.data); if (c) return qui ? { auteur: qui.u, pseudo: qui.pseudo, mine: qui.mine, ...c } : c; } };
function ficheOuvre(id) {
 const c = pubTrouve(id); if (!c) return;
 FI = { c, retour: document.activeElement }; $('#rpf')?.remove();
 document.body.insertAdjacentHTML('beforeend', `<div id="rpf" style="position:fixed;inset:0;z-index:32;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rpft"></div></div>`);
 fiche(); $('#rpf [data-rp=pfx]')?.focus();
}
function fiche() {
 const s = $('#rpf .sheet'); if (!s || !FI) return;
 const c = FI.c, { x, d, img, bg } = recVis(c), ps = c.pseudo || c.auteur_nom || '', mien = c.mine ?? (!!c.pseudo && !!pseudoGet() && c.pseudo.toLowerCase() === pseudoGet().toLowerCase()); /* c.pseudo vient du profil (unique), pas auteur_nom */
 const ing = Object.entries(x.ing || {}).filter(([, g]) => +g > 0), et = (Array.isArray(x.et) ? x.et : []).filter(t => typeof t === 'string').map(t => t.trim()).filter(Boolean);
 s.innerHTML = `<div class="mx-top"><div class="row"><h3 class="grow" id="rpft" style="margin:0">${esc(c.nom)}</h3><button class="tf-x" data-rp="pfx" aria-label="Fermer la recette">${svg(IC.x)}</button></div></div>
  ${img ? `<div class="tf-fvis" style="background:${bg}">${img}</div>` : ''}
  ${ps ? `<div class="tf-au"><span class="tf-ava" aria-hidden="true">${avaOf(ps, c.auteur)}</span><b>${esc(ps)}</b></div>` : ''}
  <p class="mut">${d.kcal} kcal · ${d.p} g de protéines la portion${+x.min ? ` · ${+x.min} min` : ''}</p>
  <h4 class="tf-lab">Ingrédients pour 1 portion</h4>
  ${ing.length ? `<ul class="tf-fing">${ing.map(([n, g]) => `<li><span>${esc(n)}</span><b>${esc(ING[n] ? qty(n, +g) : `${Math.round(+g)} g`)}</b></li>`).join('')}</ul>` : '<p class="mut">Aucun ingrédient indiqué.</p>'}
  <h4 class="tf-lab">Préparation</h4>
  ${et.length ? `<ol class="tf-fet">${et.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : '<p class="mut">L’auteur n’a pas écrit les étapes.</p>'}
  ${mien ? '<p class="mut">C’est ta recette.</p>' : `<button class="p big" data-rp="cadd" data-id="${c.id}" ${c.added ? 'disabled' : ''}>${c.added ? 'Dans ton livre ✓' : 'Ajouter à mon livre'}</button><button class="tf-implnk" data-rp="pfrec">Signaler cette recette</button>`}`;
}
function ficheFerme() { const r = FI?.retour; FI = null; $('#rpf')?.remove(); if (r?.isConnected) r.focus(); }
async function ficheSignale() {
 const id = FI?.c.id; if (!id) return;
 try { await pubRpc('tf_pub_signaler', { p_id: id, p_motif: 'inapproprie' }); } catch (e) { return MM()?.toast?.('Signalement impossible, vérifie ta connexion'); }
 const sans = L => L?.filter(z => z.id !== id); COMM.L = sans(COMM.L); RT.L = sans(RT.L); if (DEC) { DEC.L = sans(DEC.L); DEC.fil = sans(DEC.fil); }
 if (PF) PF.recettes = sans(PF.recettes); ficheFerme(); if (PF?.mode === 'view') sheetProf(); else if (DEC) sheetDec(); else if ($('#rpm')) sheetComm(); else MM()?.rerender?.(); MM()?.toast?.('Merci, c’est signalé');
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#rpf')) { e.stopImmediatePropagation(); ficheFerme(); } }, true);
async function cReport(id, motif) { try { await pubRpc('tf_pub_signaler', { p_id: id, p_motif: motif }); COMM.rep = null; COMM.L = (COMM.L || []).filter(c => c.id !== id); sheetComm(); MM()?.toast?.('Merci, c’est signalé'); } catch (er) { MM()?.toast?.('Signalement impossible, vérifie ta connexion'); } }
async function cRetire(id) { try { await pubRpc('tf_pub_retirer', { p_id: id }); COMM.L = (COMM.L || []).filter(c => c.id !== id); sheetComm(); MM()?.toast?.('Ta recette n’est plus publique'); } catch (er) { MM()?.toast?.('Impossible pour le moment'); } }

/* ---------- Profil public : pseudo, petite bio, identifiants de réseaux (les liens sont construits ici, jamais saisis) ---------- */
const NETS = [['instagram', 'Instagram', h => `https://www.instagram.com/${h}/`], ['tiktok', 'TikTok', h => `https://www.tiktok.com/@${h}`], ['youtube', 'YouTube', h => `https://www.youtube.com/@${h}`]];
let PF = null;
const monUid = () => { try { const t = JSON.parse(localStorage.getItem('tf_sess') || sessionStorage.getItem('tf_sess')).at.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(atob(t)).sub || null; } catch (e) { return null; } };
/* root : ouvert depuis le Profil, on doit pouvoir fermer d'un coup */
async function pfEdit(root = !!PF?.root) {
 let m = null; try { m = await pubRpc('tf_prof_mine', {}); } catch (e) { if (PF?.load) { PF = { mode: 'view', horsLigne: true, root }; sheetProf(); } else MM()?.toast?.('Impossible de charger ton profil, vérifie ta connexion'); return; }
 PF = { mode: 'edit', root, existe: !!m, pseudo: m?.pseudo || pseudoGet(), bio: m?.bio || '', r: { ...(m?.reseaux || {}) }, err: '' };
 /* le choix « privé » n'est proposé que si le serveur le connaît */
 const att = PF, peut = m && 'prive' in m ? true : await pubRpc('tf_abonnes', {}).then(x => !!x, () => false);
 if (PF !== att) return;
 PF.peutPrive = peut; PF.prive = !!m?.prive; PF.avant = PF.prive; sheetProf();
}
/* son propre profil : on le voit comme les autres le voient, liens compris */
async function monProfil(root) {
 const att = PF = { mode: 'view', load: true, root }; sheetProf();
 let m; try { m = await pubRpc('tf_prof_mine', {}); } catch (e) { if (PF === att) { PF = { mode: 'view', horsLigne: true, root }; sheetProf(); } return; }
 if (PF !== att) return;
 if (!m) return pfEdit(root);
 const u = monUid(); let r = null, masque = false;
 if (u) { try { r = await pubRpc('tf_prof_get2', { p_user: u }); masque = !r; } catch (e) {} }
 if (PF !== att) return;
 let gens = null; try { gens = await pubRpc('tf_abonnes', {}); } catch (e) {}
 if (PF !== att) return;
 PF = { mode: 'view', root, u, tab: 'r', ...(r || { ...m, sansStats: true, masque }), prive: !!(r?.prive ?? m.prive), gens, mine: true }; sheetProf();
 if (u) mascs([u], () => { if (PF?.u === u && PF.mode === 'view') sheetProf(); });
}
async function pfView(u) {
 PF = { mode: 'view', load: true }; sheetProf();
 try { let r; try { r = await pubRpc('tf_prof_get2', { p_user: u }); } catch (e0) { r = await pubRpc('tf_prof_get', { p_user: u }); } PF = { mode: 'view', u, tab: 'r', ...(r || { vide: true }) }; } catch (e) { PF = { mode: 'view', vide: true }; }
 sheetProf(); mascs([u], () => { if (PF?.u === u) sheetProf(); });
}
function sheetProf() {
 const s = $('#rpm .sheet'); if (!s || !PF) return;
 /* au clavier (Mac), le curseur doit rester dans la fenêtre après un redessin */
 if (PF.root) queueMicrotask(() => { if (s.isConnected && !s.contains(document.activeElement)) s.querySelector('.tf-x')?.focus({ preventScroll: true }); });
 const retour = !PF.root || (PF.mode === 'edit' && PF.existe);
 const top = t => `<div class="mx-top"><div class="row">${retour ? `<button class="tf-x tf-retour" data-rp="pfback" aria-label="Retour">${svg(IC.back)}</button>` : ''}<h3 class="grow" id="rpmt" style="margin:0">${t}</h3>${PF.root ? `<button class="tf-x" data-rp="close" aria-label="Fermer">${svg(IC.x)}</button>` : ''}</div></div>`;
 if (PF.mode === 'edit') { s.innerHTML = top('Mon profil public') + `<p class="mut" style="margin:4px 0 10px;font-size:var(--t-s)">Visible par les autres avec tes recettes partagées. Ton prénom reste privé.</p>
  <label class="tf-lab" for="pfps">Nom d’utilisateur (3 à 20 caractères)</label><input id="pfps" data-pf="pseudo" value="${esc(PF.pseudo)}" maxlength="20" autocomplete="off">
  <label class="tf-lab" for="pfbio">Petite bio (160 caractères)</label><textarea id="pfbio" data-pf="bio" rows="3" maxlength="160" placeholder="Ex. Papa de 2 enfants, cuisine rapide du soir">${esc(PF.bio)}</textarea>
  ${NETS.map(([k, l]) => `<label class="tf-lab" for="pf-${k}">${l} (ton identifiant, sans @)</label><input id="pf-${k}" data-pf="r-${k}" value="${esc(PF.r[k] || '')}" maxlength="200" autocomplete="off" autocapitalize="off" placeholder="ex. toqueforme">`).join('')}
  ${PF.peutPrive ? `<label class="tf-prive" for="pfprive"><input type="checkbox" id="pfprive" data-pf="prive" ${PF.prive ? 'checked' : ''}><span><b>Profil privé</b><small>Tes recettes, séances et liens ne sont visibles que par les abonnés que tu acceptes. Ton pseudo et ta bio restent visibles.</small></span></label>` : ''}
  ${PF.err ? `<p class="tf-tkerr" role="alert">${esc(PF.err)}</p>` : ''}
  <button class="p big" data-rp="pfsave" style="margin-top:14px">Enregistrer</button>`; return; }
 if (PF.load) { s.innerHTML = top('Profil') + '<p class="mut" role="status">Chargement…</p>'; return; }
 if (PF.horsLigne) { s.innerHTML = top('Profil') + '<p class="mut" role="alert">Impossible de charger ton profil, vérifie ta connexion.</p><button class="p big" data-rp="pfmoi">Réessayer</button>'; return; }
 if (PF.vide) { s.innerHTML = top('Profil') + '<p class="mut">Ce profil n’est pas disponible.</p>'; return; }
 const liens = NETS.filter(([k]) => PF.reseaux?.[k]).map(([k, l, f]) => `<a class="tf-pfn tf-pfn-${k}" href="${f(encodeURIComponent(PF.reseaux[k]))}" target="_blank" rel="noopener noreferrer">${l}</a>`).join('');
 const nr = (PF.recettes || []).length, ferme = !PF.mine && PF.prive && PF.voit === false;
 const qui = (x, boutons) => `<li><button class="tf-who" data-rp="pfview" data-u="${esc(x.u)}"><b>${esc(x.pseudo || 'Sans pseudo')}</b></button>${boutons}</li>`;
 const gens = !PF.mine || !PF.gens ? '' : `${PF.gens.demandes?.length ? `<section class="tf-gens"><h4>Demandes d’abonnement</h4><ul>${PF.gens.demandes.map(x => qui(x, `<button class="p" data-rp="pfok" data-u="${esc(x.u)}">Accepter</button><button class="s" data-rp="pfnon" data-u="${esc(x.u)}">Refuser</button>`)).join('')}</ul></section>` : ''}
  ${PF.gens.abonnes?.length ? `<details class="tf-gens"${PF.voirAbo ? ' open' : ''}><summary>Mes abonnés (${PF.gens.abonnes.length})</summary><ul>${PF.gens.abonnes.map(x => qui(x, `<button class="s" data-rp="pfnon" data-u="${esc(x.u)}" data-a="1">Retirer</button>`)).join('')}</ul></details>` : ''}`;
 s.innerHTML = top('Profil') + `<div class="tf-pfh"><span class="tf-pfa tf-ring2" aria-hidden="true">${avaOf(PF.mine && pseudoGet() ? pseudoGet() : PF.pseudo, PF.u, 96)}</span><b class="tf-pfname">${esc(PF.pseudo)}</b>${PF.bio ? `<p class="tf-pfbio">${esc(PF.bio)}</p>` : ''}
  ${PF.mine && PF.prive ? '<p class="tf-pfbio">Profil privé</p>' : ''}
  ${PF.sansStats ? '' : `<div class="tf-pfst">${ferme ? '' : `<span><b>${nr}</b>recette${nr > 1 ? 's' : ''}</span><span><b>${(PF.seances || []).length}</b>séance${(PF.seances || []).length > 1 ? 's' : ''}</span>`}<span><b>${PF.abonnes ?? 0}</b>abonné${PF.abonnes > 1 ? 's' : ''}</span></div>`}${liens ? `<div class="tf-pfns">${liens}</div>` : ''}${PF.mine || PF.abonnes === undefined ? '' : `<button class="${PF.suit || PF.demande ? 's' : 'p'} big tf-suivre" data-rp="pfsuit" aria-pressed="${!!(PF.suit || PF.demande)}">${PF.suit ? 'Abonné ✓' : PF.demande ? 'Demande envoyée' : PF.prive ? 'Demander à suivre' : 'Suivre'}</button>`}</div>
  ${gens}
  ${ferme ? `<p class="mut">Ce profil est privé. ${PF.demande ? 'Tu verras ses recettes et ses séances dès que ta demande sera acceptée.' : 'Abonne-toi pour voir ses recettes et ses séances.'}</p>` : PF.sansStats ? `<p class="mut">${PF.masque ? 'Ton profil est masqué aux autres après plusieurs signalements. Écris à toqueforme@gmail.com pour le faire vérifier.' : 'Tes recettes et séances partagées ne sont pas disponibles pour le moment.'}</p>` : `<div class="seg tf-cseg" role="group" aria-label="Contenu du profil"><button data-rp="ptab" data-v="r" class="${PF.tab !== 's' ? 'on' : ''}" aria-pressed="${PF.tab !== 's'}">Recettes</button><button data-rp="ptab" data-v="s" class="${PF.tab === 's' ? 'on' : ''}" aria-pressed="${PF.tab === 's'}">Séances</button></div>
  ${PF.tab === 's' ? `<div class="tf-grid">${(PF.seances || []).map(c => sCard(c)).join('') || '<p class="mut">Aucune séance publiée.</p>'}</div>` : `<div class="tf-grid">${(PF.recettes || []).map(c => { const x = c.data || {}; regNut(x); const d = mkPlat('c' + c.id, c.nom, autoTags(x.ing || {}), +x.min || 0, x.ing || {}); const vis = jpg(c.photo) ? `<span class="tf-gv tf-viz tf-art" data-viz="viande" aria-hidden="true"><img class="tf-gph" src="${c.photo}" alt=""></span>` : thBig(d);
   return `<div class="tf-gc tf-cc tf-ouvre" data-rp="pfiche" data-id="${c.id}">${vis}<span class="tf-gt"><b>${titreR(c)}</b><small>${d.kcal} kcal · ${d.p} g prot.</small><small>${c.n_ajouts} ajout${c.n_ajouts > 1 ? 's' : ''}</small></span><div class="tf-ccb">${PF.mine ? '' : `<button class="p" data-rp="cadd" data-id="${c.id}" ${c.added ? 'disabled' : ''}>${c.added ? 'Ajoutée ✓' : 'Ajouter'}</button>`}</div></div>`; }).join('') || '<p class="mut">Aucune recette publiée.</p>'}</div>`}`}
  ${PF.mine ? `<button class="tf-implnk" data-rp="pfedit">Modifier mon profil</button>` : `<button class="tf-implnk" data-rp="pfrep">Signaler ce profil</button><button class="tf-implnk" data-rp="pfblk">Bloquer ce profil</button>`}`;
}
document.addEventListener('input', e => { const k = e.target.dataset?.pf; if (!k || !PF || PF.mode !== 'edit') return; if (k === 'prive') PF.prive = e.target.checked; else if (k === 'pseudo') PF.pseudo = e.target.value; else if (k === 'bio') PF.bio = e.target.value.slice(0, 160); else if (/^p[tv]-\d$/.test(k)) PF.perfs[+k[3]][k[1]] = e.target.value; else if (k.startsWith('r-')) PF.r[k.slice(2)] = e.target.value.replace(/^@/, '').trim(); });
/* identifiant saisi, ou lien du profil collé en entier. null : ce n'est pas un profil de ce réseau (vidéo, autre site…) */
const LIENS = { instagram: /^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/(?:_u\/)?(?!(?:p|reel|reels|stories|tv|explore)(?:[\/?#]|$))([\w.-]+)\/?(?:[?#].*)?$/i, tiktok: /^(?:https?:\/\/)?(?:www\.|m\.)?tiktok\.com\/@([\w.-]+)\/?(?:[?#].*)?$/i, youtube: /^(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\/@([\w.-]+)\/?(?:[?#].*)?$/i };
function idReseau(k, saisie) { const v = String(saisie || '').trim(); if (!v) return ''; const lien = LIENS[k].exec(v)?.[1]; if (lien) return lien.length <= 40 ? lien : null; if (/(instagram|tiktok|youtube)\.com|youtu\.be/i.test(v)) return null; const id = v.replace(/^@/, ''); return /^[\w.-]{1,40}$/.test(id) ? id : null; }
async function pfSave() {
 const p = pseudoOk(PF.pseudo); if (p.length < 3) { PF.err = 'Un pseudo fait au moins 3 caractères.'; return sheetProf(); }
 if (window.PROPRE && !window.PROPRE(p, PF.bio || '', ...Object.values(PF.r).map(String))) { PF.err = 'Ton profil contient une insulte : reformule-le.'; return sheetProf(); }
 const r = {}; for (const [k, l] of NETS) { const v = idReseau(k, PF.r[k]); if (v === null) { PF.err = `${l} : écris ton identifiant (lettres, chiffres, point, tiret ou _) ou colle le lien de ton profil.`; return sheetProf(); } if (v) r[k] = v; }
 const change = PF.peutPrive && PF.prive !== PF.avant, prive = () => pubRpc('tf_prof_prive', { p_on: PF.prive });
 try { // passage en privé d'abord (rien de neuf ne devient public si la suite échoue) ; un tout nouveau profil n'existe pas encore
  let fait = false; if (change && PF.prive) { try { await prive(); fait = true; } catch (e) {} }
  await pubRpc('tf_prof_save', { p_pseudo: p, p_bio: PF.bio.trim() || null, p_reseaux: r });
  if (change && !fait) await prive();
  pseudoSave(p); MM()?.toast?.('Profil public enregistré'); COMM.L = null; monProfil(!!PF?.root); }
 catch (e) { PF.err = /pris/.test(e.message) ? 'Ce nom est déjà pris, essaie-en un autre.' : /invalide/.test(e.message) ? 'Vérifie le pseudo et les identifiants (lettres, chiffres, point, tiret).' : 'Impossible pour le moment, vérifie ta connexion.'; sheetProf(); }
}
async function pfReport() { try { await pubRpc('tf_prof_signaler', { p_user: PF.u, p_motif: 'profil' }); MM()?.toast?.('Merci, c’est signalé'); PF = null; sheetComm(); } catch (e) { MM()?.toast?.('Signalement impossible, vérifie ta connexion'); } }

/* ---------- Suivre, séances publiques, Découvrir ---------- */
const DUMB = '<svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h3M18 12h3M6 8v8M18 8v8M9 6v12M15 6v12M9 12h6"/></svg>';
const sCard = (c, pseudo) => `<div class="tf-gc tf-cc"><span class="tf-gv tf-sv" aria-hidden="true">${DUMB}</span><span class="tf-gt"><b>${esc(c.nom)}</b>${pseudo ? `<small class="mut">par ${c.auteur ? `<button class="tf-aut" data-rp="pfview" data-u="${esc(c.auteur)}">${esc(pseudo)}</button>` : esc(pseudo)}</small>` : ''}<small>${esc(c.meta || '')}</small><small>${c.n_copies ?? c.n ?? 0} copie${(c.n_copies ?? c.n ?? 0) > 1 ? 's' : ''}</small></span>
 <div class="tf-ccb">${!pseudo && PF?.mine ? '' : `<button class="p" data-rp="scopy" data-id="${c.id}" data-p="${esc(pseudo || PF?.pseudo || '')}">Copier dans mes séances</button>`}</div></div>`;
async function pfSuit() {
 if (!PF?.u) return; const u = PF.u, on = !(PF.suit || PF.demande), att = PF;
 try {
  const n = await pubRpc('tf_suivre', { p_user: u, p_on: on });
  if (PF !== att) return;
  if (PF.prive) return pfView(u); /* ce qu'on a le droit de voir vient de changer */
  PF.suit = on; PF.abonnes = n; sheetProf();
 }
 catch (e) { MM()?.toast?.(/profil requis/.test(e.message) ? 'Choisis d’abord ton pseudo public (Profil, Profil public)' : 'Impossible pour le moment, vérifie ta connexion'); }
}
/* accepter, refuser ou retirer un abonné */
async function pfRepond(u, ok, abo) {
 try { await pubRpc('tf_abonne_repondre', { p_user: u, p_ok: ok }); if (PF?.mine) { const g = await pubRpc('tf_abonnes', {}); PF.gens = g; PF.abonnes = g?.abonnes?.length ?? PF.abonnes; PF.voirAbo = abo; sheetProf(); } }
 catch (e) { MM()?.toast?.('Impossible pour le moment, vérifie ta connexion'); }
}
async function pfBlock() {
 try { await pubRpc('tf_bloquer', { p_user: PF.u, p_on: true }); MM()?.toast?.('Profil bloqué : vous ne vous verrez plus'); PF = null; if (DEC) { sheetDec(); loadDec(); } else sheetComm(); }
 catch (e) { MM()?.toast?.('Impossible pour le moment, vérifie ta connexion'); }
}
const cpKey = () => 'tf_dcp_' + Math.floor((Date.now() - 345600000) / 604800000);
async function sCopy(id, de) {
 const n = +(localStorage.getItem(cpKey()) || 0); if (n >= 2 && window.AB && !AB.gate('comm')) return;
 try { const d = await pubRpc('tf_seance_copier', { p_id: id }); localStorage.setItem(cpKey(), n + 1); $('#rpm')?.remove(); window.MU?.importSeance?.(d.data, d.nom, de || ''); }
 catch (e) { MM()?.toast?.('Copie impossible, vérifie ta connexion'); }
}
let DEC = null;
const DMUS = [['Pecs', /pectora/], ['Dos', /\bdos\b/], ['Épaules', /paule/], ['Jambes', /jamb|cuisse|quadri|fessier/], ['Bras', /bras|biceps|triceps/], ['Abdos', /abdo/]];
const hsh = (t, m, i) => [...String(t)].reduce((h, c) => (h * m + c.charCodeAt(0)) >>> 0, i);
/* La photo de profil est la mascotte choisie : la mienne vient de mon profil, celle des autres du serveur (sinon un dessin tiré du pseudo) */
const MASCS = {};
const mascOk = m => !!(m && window.MASC?.IDS.includes(m.m) && Object.values(window.MASC.FONDS).includes(m.fond) && (!m.acc || window.MASC.ACCS.some(a => a[0] === m.acc)));
const maMasc = () => { const me = window.MX?.me?.(); if (!me || !window.MASC) return null; const c = window.MASC.of(me); return { m: c.m, fond: c.fond, ...(c.acc ? { acc: c.acc } : {}) }; };
function avaOf(ps, uid, taille = 64) {
 const M = window.MASC; if (!M) return '';
 const mien = !!pseudoGet() && String(ps).toLowerCase() === pseudoGet().toLowerCase(), c = mien ? maMasc() : mascOk(MASCS[uid]) ? MASCS[uid] : null;
 const x = c || { m: M.IDS[hsh(ps, 31, 7) % M.IDS.length], fond: Object.values(M.FONDS)[hsh(ps, 17, 3) % Object.values(M.FONDS).length] };
 return M.rond(x.m, { fond: x.fond, acc: x.acc }, taille);
}
let mascEnvoi = '';
/* Envoie ma mascotte avec mon profil public et lit celles des auteurs affichés ; sans effet si le serveur ne les connaît pas encore */
async function mascs(ids, redraw) {
 try {
  const ps = pseudoGet(), moi = maMasc(), cle = JSON.stringify([ps, moi]);
  if (ps && moi && cle !== mascEnvoi) { await pubRpc('tf_prof_masc_set', { p_pseudo: ps, p_masc: moi }); mascEnvoi = cle; }
  const u = [...new Set(ids.filter(i => i && !(i in MASCS)))].slice(0, 100); if (!u.length) return;
  const r = await pubRpc('tf_prof_mascs', { p_users: u }) || {}; u.forEach(i => MASCS[i] = r[i] || null);
  if (u.some(i => mascOk(MASCS[i]))) redraw();
 } catch (e) {}
}
const FOND = ['#FFE9B0', '#D6EBDD', '#FFD9D0', '#DDE6FF', '#F3E3FF', '#FFF1C9'];
function openDec() { if (!$('#rpm')) document.body.insertAdjacentHTML('beforeend', `<div id="rpm" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rpmt"></div></div>`); DEC = { q: '', tab: 'tout', tri: 'hasard', fl: {}, fo: false, L: null, fil: null, sui: {}, err: '' }; PF = null; sheetDec(); loadDec(); pubRpc('tf_fil2', {}).catch(() => pubRpc('tf_fil', {})).then(r => { if (DEC) { DEC.fil = r || []; sheetDec(); } }).catch(() => {}); }
/* Recherche : le serveur trouve par nom ou pseudo ; on y ajoute, parmi les derniers partages, ceux qui contiennent l'ingrédient ou travaillent le muscle tapé */
function decCorrespond(c, q) {
 const dans = t => aLesMots(t, q);
 if (dans(c.nom + ' ' + (c.pseudo || ''))) return true;
 if (c.kind === 'recette') return dans(c.nom + ' ' + Object.keys(c.data?.ing || {}).join(' '));
 const es = Array.isArray(c.data?.es) ? c.data.es : [], res = window.MU?.exMuscles?.(q) || [];
 return dans(es.map(e => e?.ex).join(' ')) || (res.length > 0 && es.some(e => res.some(re => re.test(nrm(e?.ex || '')))));
}
async function decDonnees() {
 if (DEC.tab === 'abos') return DEC.fil = DEC.fil || await pubRpc('tf_fil2', {}).catch(() => pubRpc('tf_fil', {})) || [];
 const q = DEC.q, arg = { p_q: q, p_type: DEC.tab === 'recette' || DEC.tab === 'seance' ? DEC.tab : null, p_tri: DEC.tri };
 if (!q) return await pubRpc('tf_decouvrir', arg) || [];
 const [a, b] = await Promise.all([pubRpc('tf_decouvrir', arg), pubRpc('tf_decouvrir', { ...arg, p_q: '', p_tri: 'recents' }).catch(() => [])]);
 const vus = new Set((a || []).map(c => c.id));
 return [...(a || []), ...(b || []).filter(c => !vus.has(c.id) && decCorrespond(c, q))];
}
let decSeq = 0, decTm = 0;
async function loadDec() {
 const n = ++decSeq; DEC.L = null; DEC.err = ''; sheetDec();
 let L = null, err = ''; try { L = await decDonnees(); } catch (e) { err = 'Impossible de charger pour le moment. Vérifie ta connexion.'; }
 if (!DEC || n !== decSeq) return; DEC.L = L; DEC.err = err;
 sheetDec(); mascs([...(DEC.L || []), ...(DEC.fil || [])].map(c => c.auteur), () => { if (DEC && !PF) sheetDec(); });
}
/* Pendant la frappe : on ne redessine que les résultats, le clavier reste ouvert */
function decRes() { const x = $('#rpdres'); if (x && DEC && !PF) x.innerHTML = decResHtml(); }
async function decCherche() {
 const n = ++decSeq; DEC.err = ''; if (DEC.tab !== 'abos') DEC.L = null; decRes();
 let L = null, err = ''; try { L = await decDonnees(); } catch (e) { err = 'Impossible de charger pour le moment. Vérifie ta connexion.'; }
 if (!DEC || n !== decSeq) return; DEC.L = L; DEC.err = err; decRes(); mascs((L || []).map(c => c.auteur), () => decRes());
}
/* Ce que l'appli propose elle-même pour le mot tapé : des plats et une séance du muscle */
function decIdees() {
 const q = DEC.q; if (!q || DEC.tab === 'abos') return '';
 /* d'abord les plats qui contiennent le mot ; la faute de frappe n'est tolérée que sur les mots longs (« crêpe » ne doit pas donner « crème ») */
 const mots = motsQ(q), exact = allPlats().filter(d => aLesMots(d.nom + ' ' + Object.keys(d.ing).join(' '), q));
 const plats = DEC.tab === 'seance' ? [] : (exact.length || mots.some(w => w.x.length < 6) ? exact : allPlats().filter(trouve(q))).sort((a, b) => nrmQ(b.nom).includes(nrmQ(q)) - nrmQ(a.nom).includes(nrmQ(q)));
 const s = DEC.tab === 'recette' ? null : window.MU?.chercheMuscle?.(q);
 return (s ? `<h4 class="tf-lab">Séance</h4><ul class="tf-lib"><li><button data-rp="dmusc" data-v="${s.ms.join(' ')}"><span class="tf-mico">${DUMB}</span><span class="grow"><b>Séance ${esc(s.nom)}</b><small class="mut">${esc(s.ex.join(', '))}</small></span></button></li></ul>` : '')
  + (plats.length ? `<h4 class="tf-lab">Plats</h4><ul class="tf-lib">${plats.slice(0, 5).map(d => `<li><button data-rp="dplat" data-id="${esc(d.id)}">${th(d)}<span class="grow"><b>${esc(d.nom)}</b><small class="mut">${d.kcal} kcal · ${d.p} g de protéines${d.min ? ` · ${d.min} min` : ''}</small></span></button></li>`).join('')}</ul>${plats.length > 5 ? `<button class="big" data-rp="dplats">Voir les ${plats.length} plats</button>` : ''}` : '');
}
/* Ouvre l'onglet Recettes sur la même recherche (et la fiche du plat touché) */
function decVersRepas(id) { if (!MM()?.go) return; RT.tab = 'rec'; RT.f = 'tout'; RT.e = ''; RT.q = DEC.q; RT.n = 40; MM().go('repas'); if (id) openRec(id, 'view'); }
function decList() {
 const f = DEC.fl; return (DEC.L || []).filter(c => {
  if ((DEC.tab === 'recette' || DEC.tab === 'seance') && c.kind !== DEC.tab) return false;
  if (DEC.tab === 'abos' && DEC.q && !(c.nom + ' ' + (c.pseudo || '')).toLowerCase().includes(DEC.q.toLowerCase())) return false;
  if (c.kind === 'recette' && (f.rapide || f.prot)) { const x = c.data || {}; regNut(x); const d = mkPlat('c' + c.id, c.nom, autoTags(x.ing || {}), +x.min || 0, x.ing || {}); if (f.rapide && !(+x.min && +x.min <= 20)) return false; if (f.prot && !(d.p >= 25)) return false; }
  if (c.kind === 'seance' && f.mus && c.data) { const re = DMUS.find(z => z[0] === f.mus)?.[1]; if (re && !(c.data.es || []).some(e => re.test(window.MU?.musLabel?.(e.ex) || ''))) return false; }
  return true; });
}
const sBadge = (c, i) => `<div class="tf-au"><span class="tf-ava" aria-hidden="true">${avaOf(c.pseudo || '?', c.auteur)}</span><button class="tf-who" data-rp="pfview" data-u="${esc(c.auteur)}"><b>${esc(c.pseudo || 'Anonyme')}</b></button><button class="tf-fo${DEC?.sui?.[c.auteur] ? ' on' : ''}" data-rp="dsui" data-u="${esc(c.auteur)}">${DEC?.sui?.[c.auteur] || c.suit ? 'Abonné ✓' : 'Suivre'}</button></div>`;
function postSeance(c, i) {
 const es = (c.data?.es || []), ser = es.reduce((n, e) => n + (e.rs?.length || 0), 0), mus = [...new Set(es.map(e => (window.MU?.musLabel?.(e.ex) || '').replace(/^(les?|la|l’) ?/, '')).filter(Boolean))].slice(0, 3), fmt = e => { const r = e.rs || []; return r.length ? (r.every(v => v === r[0]) ? `${r.length} × ${r[0]}${e.u === 's' ? ' s' : ''}` : r.join('/')) : ''; };
 return `<article class="tf-post tf-sp"><div class="tf-sph"><span class="tf-sphb">Séance</span><span class="tf-sphi">${DUMB}</span><h3>${esc(c.nom)}</h3>${mus.length ? `<div class="tf-spc">${mus.map(m => `<span>${esc(m)}</span>`).join('')}</div>` : ''}</div>
  ${sBadge(c, i)}
  <div class="tf-kp"><div><b>${es.length || '·'}</b><span>exercices</span></div><div><b>${ser || '·'}</b><span>séries</span></div><div><b>${c.n ?? 0}</b><span>copies</span></div></div>
  ${es.slice(0, 5).map(e => `<div class="tf-ex"><span>${esc(e.ex)}</span><b>${esc(fmt(e))}</b></div>`).join('')}${es.length > 5 ? `<div class="tf-ex mut"><span>et ${es.length - 5} autre${es.length - 5 > 1 ? 's' : ''}</span></div>` : ''}
  <button class="p big tf-cta" data-rp="scopy" data-id="${c.id}" data-p="${esc(c.pseudo || '')}">Copier dans mes séances</button></article>`;
}
function recVis(c) {
 const x = c.data || {}; regNut(x); const d = mkPlat('c' + c.id, c.nom, autoTags(x.ing || {}), +x.min || 0, x.ing || {});
 const img = jpg(c.photo) ? `<img class="tf-pimg" src="${c.photo}" alt="">` : (window.DA ? DA.svg({ id: c.id, nom: c.nom, ing: x.ing || {} }) : '');
 return { x, d, img, bg: FOND[hsh(c.id, 13, 5) % FOND.length] };
}
function postFeat(c, i) {
 const { x, d, img, bg } = recVis(c);
 return `<article class="tf-post tf-feat tf-ouvre" data-rp="pfiche" data-id="${c.id}" style="background:${bg}"><div class="tf-fimg">${img}</div><div class="tf-fsh"></div><span class="tf-fbd">À la une</span>
  <div class="tf-finf"><h3>${titreR(c)}</h3><div class="tf-fch"><span>${d.p} g prot.</span>${+x.min ? `<span>${+x.min} min</span>` : ''}<span>${c.n} ajout${c.n > 1 ? 's' : ''}</span></div>
  <div class="tf-fau"><span class="tf-ava" aria-hidden="true">${avaOf(c.pseudo || '?', c.auteur)}</span><button class="tf-who" data-rp="pfview" data-u="${esc(c.auteur)}"><b>${esc(c.pseudo || 'Anonyme')}</b></button><button class="tf-fadd" data-rp="cadd" data-id="${c.id}">Ajouter</button></div></div></article>`;
}
function postMini(c, i) {
 const { d, img, bg } = recVis(c);
 return `<article class="tf-mini tf-ouvre" data-rp="pfiche" data-id="${c.id}"><div class="tf-mim" style="background:${bg}">${img}</div><div class="tf-min"><b>${titreR(c)}</b><small>${c.pseudo ? '@' + esc(c.pseudo) + ' · ' : ''}${d.p} g prot.</small><div class="tf-mac"><button class="p" data-rp="cadd" data-id="${c.id}">Ajouter</button><button class="tf-flag" data-rp="crep2" data-id="${c.id}" aria-label="Signaler">${svg(IC.flag || IC.x, 16)}</button></div></div></article>`;
}
const pubCarte = () => window.AB?.pubs?.() ? `<aside class="tf-pubf" aria-label="Publicité"><small>Publicité</small><h3>Toque & Forme+</h3><p>Plats illimités, plan de cuisson, tous les programmes, et plus aucune publicité.</p><button class="p" data-ab="open">Voir les offres</button></aside>` : '';
/* Encarts « Sponsorisé » (gratuit seulement) : un emplacement sur Découvrir, un sur Courses, deux marques différentes, vendus en direct au forfait.
   Sans régie ni suivi : le même encart pour tout le monde, rien n'est choisi d'après le profil, la liste ou le journal.
   Tant qu'aucun accord n'est signé : aucun nom ni logo de vraie marque, seulement l'emplacement libre. Avec un partenaire, remplacer nom, txt, url, lien. */
const SPONSORS = {
 decouvrir: { nom: 'Ta marque de sport ici', txt: 'Un partenaire qui équipe tes séances : haltères, tapis, élastiques.' },
 courses: { nom: 'Ta marque alimentaire ici', txt: 'Un partenaire pour tes repas : son produit présenté en une phrase.' }
};
const pubSpon = place => { if (!window.AB?.pubs?.()) return ''; const x = SPONSORS[place]; if (!x?.url) return '';   // emplacement sans partenaire : rien n'est affiché
 const url = x.url || 'mailto:toqueforme@gmail.com?subject=Partenariat%20Toque%20%26%20Forme';
 return `<aside class="tf-pubf tf-pubp" aria-label="Contenu sponsorisé${x.url ? '' : ', emplacement libre'}"><small>Sponsorisé${x.url ? '' : ' · emplacement libre'}</small><h3>${x.nom}</h3><p>${x.txt}</p><a class="tf-publ" href="${url}"${x.url ? ' target="_blank" rel="noopener noreferrer sponsored"' : ''}>${x.lien || 'Devenir partenaire'}</a></aside>`; };
function feedHtml(L) {
 let out = '', minis = '', feat = false; const flush = () => { if (minis) { out += `<div class="tf-duo">${minis}</div>`; minis = ''; } };
 L.forEach((c, i) => { if (i === 1 || i === 5) { flush(); out += i === 1 ? pubCarte() : pubSpon('decouvrir'); } if (c.kind === 'seance') { flush(); out += postSeance(c, i); } else if (!feat) { feat = true; out += postFeat(c, i); } else minis += postMini(c, i); });
 flush(); if (L.length === 1) out += pubCarte(); if (L.length <= 5) out += pubSpon('decouvrir'); return out;
}
/* Mot de Toqui en haut de Découvrir : l'app est nouvelle, on invite à partager. « × » le range pour de bon sur ce téléphone. */
const motCle = () => `tf_motdec.${window.MX?.me?.() || ''}`;
function motToqui() {
 let vu = ''; try { vu = localStorage.getItem(motCle()) || ''; } catch (e) {}
 if (vu || DEC.tab !== 'tout' || DEC.q || !window.MASC?.pose) return '';
 return `<section class="tf-mot" aria-label="Un mot de Toqui"><span class="tf-toqm" aria-hidden="true">${MASC.pose('toqui', 'salut', {}, 104)}</span><div class="tf-toqb"><button class="tf-motx" data-rp="motx" aria-label="Masquer ce message">${svg(IC.x, 16)}</button><b>Bienvenue ${GENS.chez} !</b><span>L’app est toute neuve et la bande se forme tout juste. Ajoute tes recettes et tes séances, elles donneront des idées aux autres. Merci d’être là dès le début, je te garde une place à table !</span><div class="tf-motb"><button class="tf-chip" data-rp="motrec">Ma recette</button><button class="tf-chip" data-rp="motsea">Ma séance</button></div></div></section>`;
}
function decResHtml() {
 const L = DEC.L === null ? [] : decList(), idees = decIdees(), q = DEC.q;
 const reste = DEC.err ? `<p class="tf-tkerr" role="alert">${DEC.err}</p>` : DEC.L === null ? '<p class="mut" role="status">Chargement…</p>' : L.length ? `${idees ? `<h4 class="tf-lab">${GENS.les}</h4>` : ''}<div class="tf-feed">${feedHtml(L)}</div>` : idees ? '' : `<p class="mut">${DEC.tab === 'abos' ? 'Rien pour le moment. Abonne-toi à des profils depuis « Pour toi ».' : q || DEC.fl.rapide || DEC.fl.prot || DEC.fl.mus ? 'Rien ne correspond. Essaie un autre mot.' : 'Rien de partagé pour le moment.'}</p>${pubSpon('decouvrir')}`;
 return motToqui() + idees + reste;
}
function sheetDec() {
 const s = $('#rpm .sheet'); if (!s || !DEC) return;
 if (PF) return sheetProf();
 const ch = (a, k, l, on) => `<button class="tf-chip${on ? ' on' : ''}" data-rp="${a}" data-v="${k}" aria-pressed="${!!on}">${l}</button>`;
 const seen = new Set(), sto = (DEC.fil || []).filter(c => c.auteur && !seen.has(c.auteur) && seen.add(c.auteur)).slice(0, 12);
 s.innerHTML = `<div class="mx-top"><div class="row"><h3 class="grow tf-dh" id="rpmt">Découvrir</h3><button class="tf-ic" data-rp="dfo" aria-label="Filtres" aria-expanded="${DEC.fo}">${svg(IC.filter || IC.search, 18)}</button><button class="tf-x" data-rp="back" aria-label="Fermer">${svg(IC.x)}</button></div></div>
  <div class="tf-srch">${svg(IC.search, 18)}<input id="rpdq" type="search" placeholder="Plat, séance, pseudo…" value="${esc(DEC.q)}" autocomplete="off" enterkeyhint="search" aria-label="Chercher un plat, une séance ou un pseudo"></div>
  ${sto.length ? `<div class="tf-sto" role="list" aria-label="Tes abonnements">${sto.map(c => `<button class="tf-st" role="listitem" data-rp="pfview" data-u="${esc(c.auteur)}"><span class="tf-ring"><span class="tf-ava">${avaOf(c.pseudo || '?', c.auteur)}</span></span><small>${esc(c.pseudo || '')}</small></button>`).join('')}</div>` : ''}
  <div class="tf-chips" role="group" aria-label="Contenu">${[['tout', 'Pour toi'], ['recette', 'Recettes'], ['seance', 'Séances'], ['abos', 'Abonnements']].map(([k, l]) => ch('dtab', k, l, DEC.tab === k)).join('')}</div>
  ${DEC.fo ? `<div class="tf-fop"><div class="tf-chips" role="group" aria-label="Tri">${[['hasard', 'Au hasard'], ['populaires', 'Populaires'], ['recents', 'Récents']].map(([k, l]) => ch('dtri', k, l, DEC.tri === k)).join('')}</div>
  ${DEC.tab !== 'seance' ? `<div class="tf-chips" role="group" aria-label="Filtres recettes">${ch('dfl', 'rapide', 'Rapide (20 min)', DEC.fl.rapide)}${ch('dfl', 'prot', 'Protéiné (25 g)', DEC.fl.prot)}</div>` : ''}
  ${DEC.tab !== 'recette' ? `<div class="tf-chips" role="group" aria-label="Muscle">${DMUS.map(([l]) => ch('dmus', l, l, DEC.fl.mus === l)).join('')}</div>` : ''}</div>` : ''}
  <div id="rpdres">${decResHtml()}</div>
  <button class="tf-implnk" data-rp="comm">Voir le classement ${GENS.des}</button>`;
}
/* Onglet Découvrir : la même liste, posée dans la page au lieu d'une fiche */
function decPage() { return '<div id="rpm" class="tf-pg"><div class="sheet" role="region" aria-label="Découvrir"></div></div>'; }
function decMount() {
 if (!DEC) { DEC = { q: '', tab: 'tout', tri: 'hasard', fl: {}, fo: false, L: null, fil: null, sui: {}, err: '' }; PF = null; }
 sheetDec();
 if (DEC.L === null && !DEC.err && !DEC.busy) { DEC.busy = 1; loadDec().finally(() => { if (DEC) DEC.busy = 0; }); }
}
function openMonProfil() { if (!$('#rpm')) document.body.insertAdjacentHTML('beforeend', `<div id="rpm" style="position:fixed;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rpmt"></div></div>`); DEC = null; monProfil(true); $('#rpm [data-rp=close]')?.focus(); }
async function decSui(u) {
 const on = !(DEC.sui[u] || DEC.L?.find(c => c.auteur === u)?.suit);
 try { await pubRpc('tf_suivre', { p_user: u, p_on: on }); DEC.sui[u] = on ? 1 : 0; if (!on && DEC.L?.some(c => c.auteur === u && c.prive)) DEC.L = DEC.L.filter(c => c.auteur !== u); pubRpc('tf_fil2', {}).catch(() => pubRpc('tf_fil', {})).then(r => { if (DEC) { DEC.fil = r || []; sheetDec(); } }).catch(() => {}); sheetDec(); }
 catch (e) { MM()?.toast?.('Impossible pour le moment, vérifie ta connexion'); }
}
document.addEventListener('keydown', e => { if (e.target.id === 'rpdq' && e.target.type === 'search' && e.key === 'Enter' && DEC) { clearTimeout(decTm); DEC.q = e.target.value.trim().slice(0, 40); e.target.blur(); decCherche(); } });
document.addEventListener('input', e => { if (e.target.id !== 'rpdq' || e.target.type !== 'search' || !DEC) return; clearTimeout(decTm); decTm = setTimeout(() => { const v = e.target.value.trim().slice(0, 40); if (DEC && v !== DEC.q) { DEC.q = v; decCherche(); } }, 300); });

/* Visuel d'un plat sans photo : couleur et dessin selon ce qu'il contient */
const VIZ = {
 poisson: '<path d="M3 12c3-5 9-6 13-3l4-3v12l-4-3c-4 3-10 2-13-3z"/><circle cx="8" cy="11" r=".9" fill="currentColor"/>',
 viande: '<path d="M16.5 3.5c2.5 1 4 3.6 3.2 6.4-.9 3.1-4.4 4.6-7.2 3.5l-4.3 4.3a2 2 0 1 1-2.6 2.6 2 2 0 1 1 1.4-3.4l4.3-4.3c-1.2-2.8.3-6.2 3.4-7.2a5 5 0 0 1 1.8.1z"/>',
 fromage: '<path d="M3 16 15 6l6 4v8H3z"/><path d="M3 16h18"/><circle cx="9" cy="13" r="1"/><circle cx="16" cy="13.5" r="1.2"/>',
 sucre: '<path d="M6 11h12l-1.5 9h-9z"/><path d="M5 11a7 4 0 0 1 14 0"/><path d="M12 4v3"/>',
 vege: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19 13 11"/>',
 feculent: '<path d="M12 21V8"/><path d="M12 8c-2-1-3-3-3-5 2 0 3 2 3 5zM12 8c2-1 3-3 3-5-2 0-3 2-3 5zM12 13c-2-1-4-2-4-5 2 0 4 2 4 5zM12 13c2-1 4-2 4-5-2 0-4 2-4 5zM12 18c-2-1-4-2-4-5 2 0 4 2 4 5zM12 18c2-1 4-2 4-5-2 0-4 2-4 5z"/>'
};
function vizKind(d) {
 const t = nrm((d?.nom || '') + ' ' + Object.keys(d?.ing || {}).join(' '));
 if (/(saumon|thon|cabillaud|poisson|crevette|colin|merlu|sardine|truite|moule)/.test(t)) return 'poisson';
 if (/(gateau|crepe|cookie|muffin|pancake|brownie|dessert|compote|chocolat|porridge|granola)/.test(nrm(d?.nom || '')) && !/\bsalee?s?\b/.test(nrm(d?.nom || '').replace(/(beurre|caramel|cacahuetes?) salee?s?/g, '')) && !/jambon|lardon|poulet/.test(t)) return 'sucre';
 if (/(raclette|fondue|tartiflette|reblochon|gratin|croque|pizza|quiche|lasagne)/.test(nrm(d?.nom || ''))) return 'fromage';
 if (/(poulet|boeuf|porc|dinde|veau|agneau|jambon|lardon|saucisse|chorizo|steak|hache|canard|rosette|merguez)/.test(t)) return 'viande';
 if (/(pates|riz|quinoa|semoule|boulgour|nouille|gnocchi|patate|pommes? de terre)/.test(nrm(d?.nom || ''))) return 'feculent';
 return 'vege';
}
const thBig = d => { const ph = d.mine && S().mxpl?.[d.mine]?.ph; if (jpg(ph)) return `<span class="tf-gv tf-viz tf-art" data-viz="viande" aria-hidden="true"><img class="tf-gph" src="${ph}" alt=""></span>`; const k = vizKind(d); return `<span class="tf-gv tf-viz${window.DA ? ' tf-art' : ''}" data-viz="${k}" aria-hidden="true">${window.DA ? window.DA.svg(d) : svg(VIZ[k], 34)}</span>`; };
const th = d => { const k = vizKind(d); return `<span class="tf-th tf-viz" data-viz="${k}" aria-hidden="true">${svg(VIZ[k], 24)}</span>`; };

/* ---------- Repas plaisir ----------
   Des plats gourmands faits maison (raclette, burger, pizza…). Ce sont des plats comme les autres (étiquette « plaisir ») :
   on les trouve avec le filtre Plaisir, on les place dans le planning, les quantités et la liste de courses suivent le foyer.
   Ils ne sont jamais proposés tout seuls (au hasard, remplissage de la semaine, idées). */
const PLAISIR = [
 ['raclette', 'Raclette et charcuterie', ['viande'], 25, { 'Fromage à raclette': 200, 'Pommes de terre': 300, 'Jambon cru': 50, 'Rosette': 40, 'Jambon blanc': 40, 'Cornichons': 30 },
  ['Cuis les pommes de terre avec la peau 25 minutes dans l’eau salée, garde-les au chaud dans un torchon.', 'Coupe le fromage en tranches si besoin, dispose la charcuterie et les cornichons sur une planche.', 'Chauffe l’appareil à raclette 10 minutes avant de passer à table.', 'Chacun fait fondre son fromage et le verse sur ses pommes de terre.']],
 ['fondue', 'Fondue savoyarde', ['vege'], 25, { 'Fromage à fondue (comté, beaufort)': 200, 'Baguette': 125, 'Vin blanc': 60, 'Laitue': 50 },
  ['Coupe le pain en cubes la veille ou quelques heures avant, il doit être un peu sec.', 'Frotte le caquelon avec une gousse d’ail, verse le vin blanc et chauffe sans faire bouillir.', 'Ajoute le fromage râpé ou en dés petit à petit, en remuant en forme de 8 jusqu’à ce qu’il soit lisse.', 'Pose le caquelon sur le réchaud, sers avec la salade verte.']],
 ['tartiflette', 'Tartiflette', ['viande'], 50, { 'Pommes de terre': 300, 'Reblochon': 110, 'Lardons': 70, 'Oignons': 50, 'Crème fraîche épaisse': 30, 'Laitue': 50 },
  ['Cuis les pommes de terre épluchées 15 minutes, coupe-les en rondelles.', 'Fais dorer les lardons et les oignons émincés à la poêle.', 'Préchauffe le four à 200 °C. Dans un plat, alterne pommes de terre, lardons et crème.', 'Coupe le reblochon en deux dans l’épaisseur, pose-le croûte dessus et enfourne 25 minutes.', 'Sers avec la salade verte.']],
 ['burger', 'Burger maison et frites au four', ['viande'], 30, { 'Pain à burger': 75, 'Bœuf haché 15 %': 150, 'Cheddar': 30, 'Laitue': 15, 'Tomates': 40, 'Oignons': 15, 'Sauce burger': 20, 'Frites surgelées au four': 200 },
  ['Enfourne les frites selon le paquet, en général 20 minutes à 220 °C.', 'Forme des steaks un peu plus larges que le pain, sale et poivre.', 'Cuis-les 2 à 3 minutes de chaque côté à feu vif, pose le cheddar dessus à la fin, couvre 30 secondes.', 'Toaste les pains, monte : sauce, salade, steak, tomate, oignon.']],
 ['tacosmex', 'Tacos mexicains au bœuf', ['viande'], 25, { 'Tortillas de blé': 120, 'Bœuf haché 15 %': 130, 'Cheddar': 30, 'Tomates': 60, 'Laitue': 20, 'Avocat': 60, 'Crème fraîche épaisse': 20, 'Oignons': 20 },
  ['Fais dorer le bœuf avec l’oignon haché, 1 c. à c. de cumin, du paprika, sel et poivre.', 'Coupe tomates et avocat en dés, émince la salade, râpe le cheddar.', 'Chauffe les tortillas 30 secondes à la poêle.', 'Chacun garnit les siennes : viande, crudités, fromage et une cuillère de crème.']],
 ['frenchtacos', 'French tacos maison au poulet', ['viande'], 30, { 'Tortillas de blé': 120, 'Blanc de poulet': 150, 'Frites surgelées au four': 150, 'Cheddar': 40, 'Crème légère 15 %': 50 },
  ['Enfourne les frites.', 'Coupe le poulet en dés et fais-le dorer avec des épices (paprika, ail).', 'Sauce fromagère : chauffe la crème avec la moitié du cheddar jusqu’à ce qu’il fonde.', 'Garnis la tortilla de poulet, frites, sauce et cheddar, plie-la en carré.', 'Dore 2 minutes de chaque côté dans une poêle bien chaude, en appuyant.']],
 ['pizza', 'Pizza maison jambon, champignons, mozzarella', ['viande'], 30, { 'Rouleau de pâte à pizza': 200, 'Tomates concassées': 80, 'Mozzarella': 100, 'Jambon blanc': 60, 'Champignons de Paris': 50, 'Huile d’olive': 5 },
  ['Préchauffe le four à 250 °C (ou au maximum).', 'Étale la pâte sur la plaque, garde le papier.', 'Étale les tomates assaisonnées d’origan, puis jambon, champignons émincés et mozzarella en morceaux.', 'Enfourne 12 à 15 minutes, un filet d’huile d’olive à la sortie.']],
 ['fajitas', 'Fajitas au poulet', ['viande'], 25, { 'Tortillas de blé': 180, 'Blanc de poulet': 150, 'Poivrons': 100, 'Oignons': 50, 'Cheddar': 25, 'Crème fraîche épaisse': 25, 'Avocat': 50, 'Huile d’olive': 8 },
  ['Coupe poulet, poivrons et oignons en lanières.', 'Saisis le poulet dans l’huile 5 minutes avec paprika, cumin et un peu de piment.', 'Ajoute poivrons et oignons, 6 à 8 minutes, ils doivent rester un peu croquants.', 'Sers avec les tortillas chaudes, le cheddar râpé, la crème et l’avocat écrasé.']],
 ['croquemonsieur', 'Croque-monsieur à la béchamel et salade', ['viande'], 25, { 'Pain de mie': 120, 'Jambon blanc': 60, 'Emmental': 40, 'Lait demi-écrémé': 100, 'Beurre': 15, 'Farine': 10, 'Laitue': 50 },
  ['Béchamel : fais fondre la moitié du beurre, ajoute la farine, puis le lait petit à petit en fouettant jusqu’à ce que ça épaississe.', 'Beurre légèrement le pain, garnis de béchamel, jambon et emmental, referme.', 'Nappe le dessus de béchamel et d’emmental.', '10 minutes au four à 220 °C, gril à la fin. Sers avec la salade.']],
 ['nachos', 'Nachos gratinés au bœuf', ['viande'], 20, { 'Chips tortilla (nachos)': 80, 'Bœuf haché 15 %': 120, 'Haricots rouges (conserve)': 60, 'Cheddar': 50, 'Tomates': 50, 'Crème fraîche épaisse': 25, 'Avocat': 50 },
  ['Fais dorer le bœuf avec cumin et paprika, ajoute les haricots rouges rincés.', 'Étale les chips dans un plat, recouvre de viande et de cheddar râpé.', '8 minutes au four à 200 °C, jusqu’à ce que le fromage file.', 'Ajoute tomates en dés, avocat et crème au moment de servir.']],
 ['kebab', 'Kebab maison, sauce blanche et frites', ['viande'], 35, { 'Pain pita': 140, 'Haut de cuisse de poulet': 160, 'Yaourt grec 0 %': 40, 'Mayonnaise': 15, 'Tomates': 50, 'Laitue': 20, 'Oignons': 20, 'Frites surgelées au four': 150 },
  ['Fais mariner le poulet en lanières avec paprika, cumin, ail et un filet d’huile (30 minutes si tu as le temps).', 'Enfourne les frites.', 'Saisis le poulet à feu vif 8 à 10 minutes jusqu’à ce qu’il soit bien doré.', 'Sauce blanche : yaourt, mayonnaise, ail, citron, sel.', 'Garnis les pitas chaudes : sauce, salade, tomate, oignon, poulet.']],
 ['carbonara', 'Pâtes carbonara', ['viande', 'pates'], 20, { 'Pâtes': 120, 'Lardons': 80, 'Œufs': 60, 'Parmesan': 30 },
  ['Cuis les pâtes dans beaucoup d’eau salée.', 'Fais dorer les lardons sans matière grasse.', 'Bats les œufs avec le parmesan râpé et beaucoup de poivre.', 'Hors du feu, mélange pâtes, lardons, œufs et une louche d’eau de cuisson jusqu’à ce que ce soit crémeux.']]
 ,['lasagnes', 'Lasagnes à la bolognaise bien gratinées', ['viande', 'pates'], 60, { 'Feuilles de lasagne': 80, 'Bœuf haché 15 %': 130, 'Tomates concassées': 150, 'Oignons': 30, 'Carottes': 30, 'Mozzarella': 50, 'Parmesan': 15, 'Lait demi-écrémé': 100, 'Beurre': 10, 'Farine': 10 },
  ['Fais revenir l’oignon et la carotte hachés, ajoute le bœuf puis les tomates, mijote 15 minutes.', 'Béchamel : fais fondre le beurre, ajoute la farine, puis le lait petit à petit en fouettant.', 'Dans un plat, alterne sauce, feuilles de lasagne et béchamel, termine par la mozzarella et le parmesan.', '30 minutes au four à 190 °C, jusqu’à ce que le dessus soit bien doré.']],
 ['macandcheese', 'Mac and cheese gratiné au cheddar', ['vege', 'pates'], 30, { 'Pâtes': 110, 'Cheddar': 60, 'Lait demi-écrémé': 120, 'Beurre': 15, 'Farine': 10, 'Chapelure': 10 },
  ['Cuis les pâtes 2 minutes de moins que sur le paquet.', 'Fais fondre le beurre, ajoute la farine puis le lait en fouettant, et fais fondre le cheddar râpé hors du feu.', 'Mélange les pâtes à la sauce, verse dans un plat et saupoudre de chapelure.', '10 minutes au four à 220 °C pour la croûte.']],
 ['pouletfrit', 'Poulet croustillant façon fast-food et frites', ['viande'], 40, { 'Haut de cuisse de poulet': 180, 'Œufs': 30, 'Farine': 20, 'Chapelure': 35, 'Frites surgelées au four': 200, 'Sauce burger': 20, 'Laitue': 40 },
  ['Coupe le poulet en morceaux, sale, ajoute paprika et ail.', 'Passe chaque morceau dans la farine, l’œuf battu puis la chapelure, en appuyant.', 'Sur une plaque avec du papier, 25 minutes au four à 210 °C en retournant à mi-cuisson.', 'Enfourne les frites en même temps et sers avec la sauce et la salade.']],
 ['burgerpoulet', 'Burger de poulet croustillant', ['viande'], 35, { 'Pain à burger': 75, 'Blanc de poulet': 140, 'Œufs': 25, 'Chapelure': 30, 'Cheddar': 30, 'Laitue': 20, 'Tomates': 30, 'Mayonnaise': 15, 'Frites surgelées au four': 150 },
  ['Enfourne les frites.', 'Aplatis le poulet, passe-le dans l’œuf puis la chapelure.', 'Cuis-le 5 à 6 minutes par côté à la poêle avec un filet d’huile, pose le cheddar à la fin.', 'Toaste le pain et monte : mayonnaise, salade, poulet, tomate.']],
 ['hachis', 'Hachis parmentier gratiné et salade', ['viande'], 55, { 'Pommes de terre': 300, 'Bœuf haché 15 %': 130, 'Oignons': 40, 'Lait demi-écrémé': 60, 'Beurre': 15, 'Emmental': 30, 'Laitue': 40 },
  ['Cuis les pommes de terre 20 minutes et écrase-les avec le lait chaud et le beurre.', 'Fais revenir l’oignon puis le bœuf, sale et poivre.', 'Dans un plat : la viande, puis la purée, puis l’emmental râpé.', '20 minutes au four à 200 °C. Sers avec la salade.']],
 ['quesadillas', 'Quesadillas poulet et chorizo', ['viande'], 25, { 'Tortillas de blé': 120, 'Blanc de poulet': 100, 'Chorizo': 30, 'Cheddar': 40, 'Poivrons': 60, 'Oignons': 30, 'Crème fraîche épaisse': 25 },
  ['Coupe le poulet en petits dés, le chorizo, le poivron et l’oignon en fines lamelles.', 'Fais tout revenir 8 minutes.', 'Garnis une moitié de chaque tortilla avec le mélange et le cheddar, replie.', 'Dore 2 minutes par côté, coupe en triangles et sers avec la crème.']],
 ['gnocchis', 'Gnocchis gratinés à la mozzarella', ['vege'], 25, { 'Gnocchis': 220, 'Tomates concassées': 150, 'Mozzarella': 70, 'Parmesan': 15, 'Huile d’olive': 8 },
  ['Dore les gnocchis 8 minutes à la poêle dans l’huile.', 'Ajoute les tomates, de l’origan, sel et poivre, mijote 5 minutes.', 'Verse dans un plat, couvre de mozzarella et de parmesan.', '8 minutes sous le gril.']],
 ['pinsa', 'Pinsa jambon cru, mozzarella et roquette', ['viande'], 20, { 'Base de pinsa': 150, 'Tomates concassées': 60, 'Mozzarella': 80, 'Jambon cru': 50, 'Roquette': 20, 'Parmesan': 10 },
  ['Préchauffe le four à 230 °C.', 'Étale les tomates sur la base et ajoute la mozzarella.', '8 à 10 minutes au four.', 'À la sortie, ajoute le jambon cru, la roquette et des copeaux de parmesan.']],
 ['naan', 'Naans au fromage et poulet tikka', ['viande'], 30, { 'Pain naan': 90, 'Blanc de poulet': 140, 'Yaourt grec 0 %': 50, 'Fromage ail et fines herbes': 30, 'Tomates': 60, 'Oignons': 20 },
  ['Fais mariner le poulet en dés dans la moitié du yaourt avec curry, paprika et ail.', 'Saisis-le 8 minutes à feu vif.', 'Tartine les naans de fromage et passe-les 5 minutes au four à 200 °C.', 'Garnis de poulet, tomate, oignon et d’un peu de yaourt.']],
 ['pancakes', 'Brunch pancakes, banane et chocolat', ['vege'], 25, { 'Farine': 70, 'Lait demi-écrémé': 100, 'Œufs': 60, 'Beurre': 10, 'Banane': 100, 'Chocolat noir 70 %': 20, 'Miel': 10 },
  ['Fouette la farine, l’œuf, le lait et une pincée de levure jusqu’à une pâte lisse.', 'Cuis des petits pancakes dans une poêle beurrée, 2 minutes par côté.', 'Fais fondre le chocolat.', 'Empile les pancakes avec la banane, le chocolat et un filet de miel.']],
 ['saucissepuree', 'Saucisse purée maison, sauce aux oignons', ['viande'], 40, { 'Saucisses de Toulouse': 150, 'Pommes de terre': 300, 'Lait demi-écrémé': 60, 'Beurre': 15, 'Oignons': 80, 'Moutarde': 10 },
  ['Cuis les pommes de terre 20 minutes, écrase-les avec le lait chaud et le beurre.', 'Fais dorer les saucisses à la poêle 15 minutes à feu moyen en les retournant.', 'Dans la même poêle, fais fondre les oignons émincés 10 minutes, ajoute la moutarde et un fond d’eau.', 'Sers la purée, les saucisses et la sauce par-dessus.']],
 ['hotdog', 'Hot-dogs gratinés et frites', ['viande'], 25, { 'Pain à hot-dog': 120, 'Saucisses de Strasbourg': 100, 'Cheddar': 30, 'Oignons': 30, 'Moutarde': 10, 'Frites surgelées au four': 200 },
  ['Enfourne les frites.', 'Réchauffe les saucisses 5 minutes dans l’eau frémissante.', 'Ouvre les pains, ajoute moutarde, saucisses, oignons dorés à la poêle et cheddar.', '5 minutes sous le gril jusqu’à ce que le fromage fonde.']],
 ['couscous', 'Couscous maison merguez et poulet', ['viande'], 50, { 'Semoule': 80, 'Merguez': 60, 'Pilons de poulet': 150, 'Carottes': 80, 'Courgettes': 80, 'Pois chiches (conserve)': 60, 'Tomates concassées': 100, 'Oignons': 40 },
  ['Dore le poulet et l’oignon dans une cocotte, ajoute les épices à couscous et les tomates.', 'Ajoute les carottes et de l’eau à hauteur, mijote 20 minutes, puis les courgettes et les pois chiches 15 minutes.', 'Grille les merguez à la poêle.', 'Couvre la semoule du même volume d’eau bouillante salée 5 minutes, égraine avec un peu de beurre.']],
 ['paella', 'Paella poulet, crevettes et chorizo', ['viande', 'poisson'], 45, { 'Riz basmati': 80, 'Haut de cuisse de poulet': 100, 'Crevettes décortiquées': 60, 'Chorizo': 30, 'Poivrons': 60, 'Petits pois (surgelés)': 40, 'Tomates concassées': 60, 'Oignons': 30, 'Huile d’olive': 8 },
  ['Fais dorer le poulet et le chorizo dans l’huile, réserve.', 'Fais revenir oignon et poivron, ajoute le riz et remue 1 minute.', 'Ajoute les tomates, une pincée de curcuma, deux fois le volume d’eau, le poulet et le chorizo.', 'Cuis 15 minutes sans remuer, ajoute crevettes et petits pois les 5 dernières minutes.']],
 ['tikka', 'Poulet tikka masala crémeux et naan', ['viande'], 35, { 'Blanc de poulet': 140, 'Yaourt grec 0 %': 40, 'Tomates concassées': 120, 'Crème légère 15 %': 50, 'Oignons': 40, 'Pain naan': 90 },
  ['Fais mariner le poulet en dés dans le yaourt avec curry, cumin, paprika et ail.', 'Saisis-le 6 minutes à feu vif, réserve.', 'Fais fondre l’oignon, ajoute les tomates et mijote 10 minutes.', 'Ajoute la crème et le poulet 5 minutes. Sers avec les naans chauds.']],
 ['quichelorraine', 'Quiche lorraine et salade', ['viande'], 50, { 'Rouleau de pâte brisée': 70, 'Lardons': 60, 'Œufs': 60, 'Crème légère 15 %': 60, 'Emmental': 25, 'Laitue': 60 },
  ['Préchauffe le four à 180 °C et fonce le moule avec la pâte.', 'Fais dorer les lardons et répartis-les sur la pâte.', 'Bats les œufs avec la crème, poivre, muscade, verse et couvre d’emmental.', '35 minutes au four. Sers avec la salade.']],
 ['dauphinois', 'Gratin dauphinois et côte de porc', ['viande'], 75, { 'Pommes de terre': 250, 'Crème légère 15 %': 80, 'Lait demi-écrémé': 60, 'Côtes de porc': 160, 'Laitue': 40 },
  ['Coupe les pommes de terre en fines rondelles sans les rincer.', 'Range-les dans un plat frotté à l’ail, sale, couvre de lait et de crème.', '1 heure au four à 160 °C.', 'Cuis les côtes 5 à 6 minutes par côté à la poêle et sers avec la salade.']],
 ['cordonbleu', 'Cordon bleu, pommes de terre sautées', ['viande'], 35, { 'Cordon bleu': 100, 'Pommes de terre': 300, 'Huile d’olive': 10, 'Oignons': 30, 'Laitue': 50 },
  ['Coupe les pommes de terre en dés et précuis-les 8 minutes à l’eau.', 'Fais-les sauter dans l’huile 15 minutes avec l’oignon jusqu’à ce qu’elles croustillent.', 'Cuis le cordon bleu 6 à 7 minutes par côté à feu moyen.', 'Sers avec la salade.']],
 ['alfredo', 'Pâtes crémeuses au poulet et parmesan', ['viande', 'pates'], 25, { 'Pâtes': 110, 'Blanc de poulet': 120, 'Crème légère 15 %': 80, 'Parmesan': 25, 'Champignons de Paris': 60 },
  ['Cuis les pâtes.', 'Saisis le poulet en lanières 6 minutes, ajoute les champignons 5 minutes.', 'Verse la crème, le parmesan et une louche d’eau de cuisson.', 'Mélange avec les pâtes, poivre généreusement.']],
 ['quatrefromages', 'Pâtes aux quatre fromages', ['vege', 'pates'], 20, { 'Pâtes': 110, 'Mozzarella': 40, 'Emmental': 25, 'Parmesan': 20, 'Chèvre (bûche)': 25, 'Crème légère 15 %': 60 },
  ['Cuis les pâtes dans beaucoup d’eau salée.', 'Fais fondre les fromages dans la crème à feu très doux.', 'Détends avec un peu d’eau de cuisson.', 'Mélange et sers tout de suite, avec du poivre.']],
 ['pizzafromages', 'Pizza quatre fromages', ['vege'], 25, { 'Rouleau de pâte à pizza': 180, 'Crème légère 15 %': 30, 'Mozzarella': 60, 'Chèvre (bûche)': 30, 'Emmental': 20, 'Parmesan': 10 },
  ['Préchauffe le four au maximum.', 'Étale la pâte et nappe-la de crème.', 'Répartis les quatre fromages.', '12 à 15 minutes au four, un peu de miel à la sortie si tu aimes.']],
 ['pizzachorizo', 'Pizza chorizo, poivrons et mozzarella', ['viande'], 30, { 'Rouleau de pâte à pizza': 180, 'Tomates concassées': 80, 'Mozzarella': 90, 'Chorizo': 40, 'Poivrons': 50, 'Oignons': 20 },
  ['Préchauffe le four au maximum.', 'Étale la pâte, puis les tomates avec de l’origan.', 'Ajoute poivrons, oignon, chorizo et mozzarella.', '12 à 15 minutes au four.']],
 ['burgerveggie', 'Burger végétarien et frites', ['vege'], 30, { 'Pain à burger': 75, 'Haché végétal (soja)': 120, 'Cheddar': 30, 'Laitue': 20, 'Tomates': 40, 'Oignons': 20, 'Sauce burger': 20, 'Frites surgelées au four': 150 },
  ['Enfourne les frites.', 'Forme des galettes avec le haché végétal, assaisonne.', 'Cuis-les 4 minutes par côté, pose le cheddar à la fin.', 'Toaste les pains et monte avec la sauce et les crudités.']],
 ['tacospoisson', 'Tacos de poisson croustillant', ['poisson'], 30, { 'Tortillas de blé': 120, 'Dos de cabillaud': 150, 'Œufs': 25, 'Chapelure': 30, 'Avocat': 60, 'Tomates': 50, 'Laitue': 20, 'Crème fraîche épaisse': 20 },
  ['Coupe le cabillaud en bâtonnets, passe-les dans l’œuf puis la chapelure.', '15 minutes au four à 220 °C en retournant à mi-cuisson.', 'Coupe avocat, tomates et salade.', 'Garnis les tortillas chaudes avec le poisson, les légumes et la crème citronnée.']],
 ['fishandchips', 'Fish and chips maison', ['poisson'], 35, { 'Dos de cabillaud': 170, 'Œufs': 30, 'Farine': 20, 'Chapelure': 30, 'Frites surgelées au four': 220, 'Mayonnaise': 20, 'Cornichons': 20 },
  ['Enfourne les frites.', 'Passe le poisson dans la farine, l’œuf puis la chapelure.', 'Cuis-le 4 minutes par côté à la poêle avec un peu d’huile.', 'Sauce : mayonnaise et cornichons hachés, un filet de citron.']],
 ['crevettespanees', 'Crevettes croustillantes, riz et sauce relevée', ['poisson'], 30, { 'Crevettes décortiquées': 150, 'Chapelure': 30, 'Œufs': 30, 'Riz basmati': 70, 'Mayonnaise': 15, 'Yaourt grec 0 %': 30, 'Concombre': 60, 'Avocat': 50 },
  ['Cuis le riz.', 'Passe les crevettes dans l’œuf puis la chapelure.', 'Fais-les dorer 2 minutes par côté à la poêle.', 'Sauce : mayonnaise, yaourt et piment. Sers avec le riz, le concombre et l’avocat.']],
 ['enchiladas', 'Enchiladas au poulet gratinées', ['viande'], 40, { 'Tortillas de blé': 120, 'Blanc de poulet': 120, 'Haricots rouges (conserve)': 50, 'Tomates concassées': 150, 'Cheddar': 45, 'Oignons': 40, 'Crème fraîche épaisse': 20 },
  ['Fais revenir le poulet en petits dés avec l’oignon, ajoute les haricots, cumin et paprika.', 'Roule la garniture dans les tortillas et range-les dans un plat.', 'Couvre de tomates assaisonnées et de cheddar.', '20 minutes au four à 200 °C, sers avec la crème.']],
 ['chiligratine', 'Chili con carne gratiné et riz', ['viande'], 45, { 'Riz basmati': 60, 'Bœuf haché 15 %': 120, 'Haricots rouges (conserve)': 80, 'Maïs (conserve)': 30, 'Tomates concassées': 150, 'Oignons': 40, 'Cheddar': 30 },
  ['Fais dorer le bœuf avec l’oignon, ajoute cumin, paprika et piment.', 'Ajoute tomates, haricots et maïs, mijote 20 minutes.', 'Cuis le riz.', 'Couvre le chili de cheddar et passe 8 minutes sous le gril.']],
 ['ravioles', 'Gratin de ravioles à la crème et jambon cru', ['viande'], 25, { 'Ravioles': 150, 'Crème légère 15 %': 80, 'Emmental': 25, 'Jambon cru': 40, 'Laitue': 50 },
  ['Préchauffe le four à 200 °C.', 'Dispose les ravioles dans un plat, verse la crème, poivre.', 'Couvre d’emmental et enfourne 15 minutes.', 'Ajoute le jambon cru et sers avec la salade.']],
 ['welsh', 'Welsh au cheddar et jambon', ['viande'], 25, { 'Pain de campagne': 70, 'Cheddar': 100, 'Jambon blanc': 60, 'Moutarde': 10, 'Lait demi-écrémé': 50, 'Laitue': 60 },
  ['Fais fondre le cheddar avec le lait et la moutarde à feu doux.', 'Place le pain grillé puis le jambon dans un petit plat.', 'Nappe de la sauce au cheddar.', '10 minutes au four à 200 °C, sers avec la salade.']],
 ['rostisaumon', 'Röstis, saumon fumé et œuf mollet', ['poisson'], 25, { 'Röstis (surgelés)': 225, 'Saumon fumé': 70, 'Œufs': 60, 'Crème fraîche épaisse': 30, 'Laitue': 50, 'Avocat': 50 },
  ['Fais dorer les röstis au four ou à la poêle.', 'Cuis les œufs 6 minutes dans l’eau bouillante, refroidis et écale.', 'Pose saumon, œuf et avocat sur les röstis.', 'Ajoute la crème citronnée et la salade.']],
 ['loadedfries', 'Frites chargées cheddar et bacon', ['viande'], 30, { 'Frites surgelées au four': 250, 'Cheddar': 45, 'Bacon 3 %': 50, 'Crème fraîche épaisse': 30, 'Oignons': 20, 'Haché de poulet': 80 },
  ['Enfourne les frites bien croustillantes.', 'Fais dorer le haché avec des épices et le bacon en morceaux.', 'Répartis sur les frites avec le cheddar râpé.', '5 minutes au four, puis crème et oignon émincé.']]
].map(([id, nom, tags, min, ing, et]) => { const d = mkPlat('pl-' + id, nom, tags, min, ing); d.tags = [...tags, 'plaisir', ...(d.tags.includes('sg') ? ['sg'] : [])]; ETAPES[d.id] = et; return d; });
PLATS.push(...PLAISIR);

/* ---------- Partager sa semaine (partage.js) : les plats choisis, avec la recette des plats maison. Ni portions, ni calories de la personne. ---------- */
function shareWeek() {
 const pl = plan(); if (!pl.d.length || !window.PT) return;
 const d0 = new Date(pl.wk + 'T12:00');
 window.PT.envoyer({ kind: 'semaine', titre: `Semaine du ${d0.getDate()} ${d0.toLocaleDateString('fr-FR', { month: 'long' })}`, sous: `${pl.d.length} plat${pl.d.length > 1 ? 's' : ''} choisi${pl.d.length > 1 ? 's' : ''}. Décoche ceux que tu ne veux pas envoyer.`,
  rows: pl.d.map(id => ({ k: id, l: byId(id).nom, on: true })),
  build: sel => ({ n: sel.length, data: { plats: sel.map(id => { const d = byId(id), m = d.mine && S().mxpl?.[d.mine];
   return m ? { nom: m.nom, own: JSON.parse(JSON.stringify({ nom: m.nom, ing: m.ing, et: m.et, min: m.min, nut: m.nut, mac: m.mac })) } : { id, nom: d.nom }; }) } }) });
}
const nums = a => Array.isArray(a) && a.length <= 12 && a.every(v => typeof v === 'number' || typeof v === 'string') ? a : undefined;
function ownClean(o) {
 if (!o || typeof o !== 'object') return null; const ing = {}, nut = {}, mac = {};
 Object.entries(o.ing || {}).slice(0, 40).forEach(([n, g]) => { if (n && +g > 0) ing[String(n).slice(0, 80)] = Math.min(5000, +g); });
 if (!o.nom || !Object.keys(ing).length) return null;
 for (const n in ing) { if (nums(o.nut?.[n])) nut[n] = o.nut[n]; if (nums(o.mac?.[n])) mac[n] = o.mac[n]; }
 return JSON.parse(JSON.stringify({ nom: String(o.nom).slice(0, 80), ing, et: Array.isArray(o.et) ? o.et.slice(0, 30).map(x => String(x).slice(0, 400)) : undefined, min: +o.min || undefined, nut: Object.keys(nut).length ? nut : undefined, mac: Object.keys(mac).length ? mac : undefined }));
}
/* Semaine reçue : les plats s'ajoutent à la semaine choisie (portions et courses recalculées pour ce foyer) */
function importSemaine(data, wk, de) {
 const L = (data?.plats || []).slice(0, 30), ops = {}, ids = []; if (!L.length) return;
 const mine = Object.entries(S().mxpl || {});
 L.forEach((p, i) => {
  if (!p.own && p.id && byId(p.id)?.dz) { const wk2 = /^\d{4}-\d\d-\d\d$/.test(wk || '') ? wk : curWeek(); ops[`mxpx.${wk2}`] = [...new Set([...(ops[`mxpx.${wk2}`] || petitsSem(wk2)), p.id])]; return; }
  if (!p.own && p.id && byId(p.id) && !byId(p.id).mine) return ids.push(p.id);
  const o = ownClean(p.own); if (!o) return;
  const ex = mine.find(([, x]) => x?.nom && nrm(x.nom) === nrm(o.nom)); if (ex) return ids.push('u' + ex[0]);
  const nid = Date.now().toString(36) + i; ops[`mxpl.${nid}`] = { ...o, src: de ? `Partagé par ${String(de).slice(0, 40)}` : 'Partagé' }; ids.push('u' + nid);
 });
 if (!ids.length) { if (!Object.keys(ops).length) return MM()?.toast?.('Aucun plat à ajouter'); MM()?.setMany?.(ops); MM()?.go?.('repas'); return MM()?.toast?.('Ajouté à ta semaine'); }
 const w = /^\d{4}-\d\d-\d\d$/.test(wk || '') ? wk : curWeek(), pl = plan(w);
 let d = [...pl.d, ...ids.filter(x => !pl.d.includes(x))];
 if (window.AB && !AB.can() && d.length > Math.max(pl.d.length, AB.LIMITS.plats)) { AB.gate('plats', d.length); d = d.slice(0, Math.max(pl.d.length, AB.LIMITS.plats)); ids.length = d.length; }
 ops[`mxmp.${w}`] = { d, c: pl.c, l: pl.l, who: pl.who, k: pl.k };
 MM()?.setMany?.(ops); setWeek(w); MM()?.go?.('repas');
 MM()?.toast?.(`${ids.length} plat${ids.length > 1 ? 's' : ''} ajouté${ids.length > 1 ? 's' : ''} à ${w === lundi() ? 'cette semaine' : w === addWk(lundi(), 1) ? 'la semaine prochaine' : 'la semaine choisie'} · liste de courses à jour`);
}
/* Plats marqués « cuisinés » dans les semaines où cette personne mange avec le foyer */
const cuisines = id => Object.values(S().mxmp || {}).reduce((n, r) => n + (Array.isArray(r?.k) && (!r.who?.length || r.who.includes(id)) ? new Set(r.k).size : 0), 0);
/* Appui long sur un article de la liste ou du placard : sa fiche (renommer…) */
(() => {
 let tm = 0, lp = false, sx = 0, sy = 0;
 const off = () => { clearTimeout(tm); tm = 0; };
 const ligne = t => t.closest?.('button:not([data-rp=stnom])') ? null : t.closest?.('.tf-list li')?.querySelector('[data-rp=chk],[data-rp=stnom]');
 document.addEventListener('pointerdown', e => {
  lp = false; off(); const c = ligne(e.target); if (!c) return; sx = e.clientX; sy = e.clientY;
  tm = setTimeout(() => { tm = 0; lp = true; (c.dataset.rp === 'stnom' ? ouvrirSt : ouvrirDet)(c.dataset.k); try { navigator.vibrate?.(10); } catch (er) {} }, 450);
 });
 document.addEventListener('pointermove', e => { if (tm && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) off(); });
 ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, off));
 addEventListener('scroll', off, { passive: true, capture: true });
 document.addEventListener('contextmenu', e => { if (ligne(e.target)) e.preventDefault(); });
 // le relâchement ne doit ni cocher l'article ni toucher la fiche qui vient de s'ouvrir
 document.addEventListener('click', e => { if (lp && e.detail) { lp = false; e.stopPropagation(); e.preventDefault(); } }, true);
})();

/* Appui long sur un plat de la semaine : Changer ce plat / Retirer de la semaine */
(() => {
 let tm = 0, lp = false, sx = 0, sy = 0;
 const off = () => { clearTimeout(tm); tm = 0; };
 const close = () => document.getElementById('rplp')?.remove();
 document.addEventListener('pointerdown', e => {
  const b = e.target.closest?.('.tf-gc .tf-gb'); if (!b) return; sx = e.clientX; sy = e.clientY; off();
  tm = setTimeout(() => { tm = 0; lp = true; menu(b.dataset.id); try { navigator.vibrate?.(10); } catch (er) {} }, 450);
 });
 document.addEventListener('pointermove', e => { if (tm && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) off(); });
 ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, off));
 document.addEventListener('contextmenu', e => { if (e.target.closest?.('.tf-gc .tf-gb')) e.preventDefault(); });
 document.addEventListener('click', e => { if (lp) { lp = false; if (e.target.closest?.('.tf-gc')) { e.stopPropagation(); e.preventDefault(); } } }, true);
 function menu(id) {
  close(); const d = byId(id); if (!d) return;
  document.body.insertAdjacentHTML('beforeend', `<div id="rplp" style="position:fixed;inset:0;z-index:40;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,33,28,.32)"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(d.nom)}"><h3 style="margin:0 0 10px">${esc(d.nom)}</h3><button class="big" data-lp="chg">${svg(IC.swap, 18)} Changer ce plat</button><button class="big" data-lp="rm" style="margin-top:8px;color:#c0392b">Retirer de la semaine</button><button class="tf-implnk" data-lp="x">Annuler</button></div></div>`);
  const r = document.getElementById('rplp');
  r.onclick = ev => {
   const a = ev.target.closest('[data-lp]')?.dataset.lp; if (!a && ev.target !== r) return; close(); if (!a || a === 'x') return;
   const pl = plan(), was = pl.d.slice(); setPlan({ d: pl.d.filter(x => x !== id) });
   if (a === 'chg') { openPick(); return; }
   window.MM?.toast?.(`${d.nom} retiré de la semaine`, { label: 'Annuler', fn: () => setPlan({ d: was }) });
  };
 };
})();

window.RP = { poser, lireListe, aSortir, img, cuisines, placardBadge, ideesPlacard, ajouteAuxSemaines, openKid, enfants, plats: () => allPlats().filter(d => !d.mine).map(d => ({ id: d.id, nom: d.nom, k: Math.round(d.kcal), p: Math.round(d.p), c: Math.round(d.g || 0), g: Math.round(poidsCuit(d) / 10) * 10 })), goutsHTML, goutsMots, ingListe, idees, ideesRepas, gout, decPage, decMount, openMonProfil, pubRpc, pseudoGet, depSave, liste, histoAdd, habituels, crs, periode, tripOf, openCrs, rythme, bloque, importSemaine, shareWeek, decoupe, platsJour, weekOf, PLAISIR, plan, byId, cuisinerTout, portions, parPersonne, etapes: id => etapesOf(byId(id)), variante, baseOf, restants: w => liste(w).items.filter(x => !x.ok).length, curWeek, setWeek, cook: () => window.UX?.cook?.(plan().d.filter(x => !plan().k.includes(x))), GOUTS, profils, DRIVES, drives, prevus, PETITS, petitsSem, view, courses, PLATS, ING, needs, besoin, slots, weekKey, famille, stockGuess, stockAdd: (n, z, q = 1) => { const k = slug(n), cur = stock()[k]; return { [`mxst.${k}`]: { n: cur?.n || n, g: (cur?.g || 0) + q, z: cur?.z || z, u: 1 } }; } };
})();
