/* Toque & Forme — aliments courants supplémentaires (valeurs moyennes pour 100 g, ordre de grandeur des tables françaises).
   [nom, kcal, protéines, glucides, lipides, portion en g, libellé de la portion]. Disponibles hors ligne, recherche instantanée. */
window.ALIM = [
 // Viandes, volailles
 ['Cuisse de poulet rôtie (sans peau)',190,26,0,9.5,150,'1 cuisse'],['Poulet rôti avec peau',215,24,0,13,150,'1 portion'],['Aiguillette de poulet crue',110,23,0,1.8,100,''],
 ['Blanc de dinde (tranches)',105,22,1,1.5,40,'1 tranche'],['Steak haché 15 % cru',215,18,0,15.5,100,'1 steak'],['Steak haché 5 % cuit',160,27,0,5.5,85,'1 steak'],
 ['Rôti de bœuf cuit',175,28,0,7,100,''],['Bœuf haché 20 % cru',250,17,0,20,100,''],['Entrecôte grillée',230,26,0,14,180,'1 entrecôte'],['Bœuf bourguignon',150,16,3,8,300,'1 assiette'],
 ['Côte de porc grillée',230,27,0,13.5,150,'1 côte'],['Filet mignon de porc cuit',150,27,0,4.5,120,''],['Lardons fumés crus',280,15,0.5,24,50,''],['Lardons allumettes allégés',160,19,0.5,9,50,''],
 ['Saucisse de Toulouse cuite',290,17,0.5,24,100,'1 saucisse'],['Merguez cuite',300,16,1,26,50,'1 merguez'],['Chipolata cuite',280,15,1,24,50,'1 chipolata'],
 ['Knacki / saucisse de Strasbourg',270,12,1,24,35,'1 saucisse'],['Jambon cru',240,27,0.5,15,20,'1 tranche'],['Bacon',140,21,1,6,15,'1 tranche'],['Saucisson sec',420,26,2,34,10,'1 rondelle'],
 ['Chorizo',450,24,2,38,10,'1 rondelle'],['Pâté de campagne',300,14,2,26,30,''],['Rillettes',430,15,0.5,41,30,''],['Blanc de poulet rôti (tranches)',110,23,1,1.8,40,'1 tranche'],
 ['Gigot d’agneau rôti',230,26,0,14,150,''],['Veau (escalope) cuite',150,30,0,3,120,'1 escalope'],['Canard (magret) cuit',230,25,0,14,150,''],['Lapin cuit',175,29,0,6.5,150,''],
 ['Cordon bleu',240,13,16,14,100,'1 cordon bleu'],['Nuggets de poulet',260,15,18,14,100,'5 nuggets'],['Kebab (viande)',230,17,4,16,150,''],['Boulettes de bœuf cuites',230,18,5,15,100,''],
 ['Foie de volaille cuit',165,25,1,6.5,100,''],
 // Poissons, fruits de mer
 ['Saumon fumé',180,22,0.5,10,40,'1 tranche'],['Thon frais cuit',145,30,0,2.5,120,''],['Colin / lieu cuit',95,21,0,1,150,'1 filet'],['Merlu cuit',95,20,0,1.5,150,'1 filet'],
 ['Truite cuite',150,22,0,6.5,130,''],['Maquereau à la tomate',190,15,3,13,125,'1 boîte'],['Maquereau fumé',300,19,0,25,100,''],['Sardines grillées',200,25,0,11,100,''],
 ['Bâtonnets de surimi',105,8,15,1,15,'1 bâtonnet'],['Moules cuites',120,20,4,3,250,'1 portion'],['Poisson pané',210,13,18,9.5,100,'1 pièce'],['Thon à l’huile égoutté',190,27,0,9,100,''],
 ['Crevettes crues',80,18,0.5,0.8,100,''],['Dorade cuite',130,23,0,4.5,150,''],['Calamars cuits',120,19,3,3,100,''],['Saint-Jacques cuites',110,21,3,1,100,''],
 // Œufs, végétal
 ['Œuf dur',145,12.5,0.7,10,55,'1 œuf'],['Omelette nature',165,11,1,13,120,'2 œufs'],['Œuf au plat',195,13,0.5,15.5,55,'1 œuf'],
 ['Tofu soyeux',55,5,2,3,100,''],['Tempeh',195,19,9,11,100,''],['Seitan',140,25,6,2,100,''],['Steak végétal (soja)',200,17,6,11,100,'1 steak'],
 ['Haricots rouges cuits',110,8.5,15,0.5,150,''],['Haricots blancs cuits',105,7,15,0.6,150,''],['Fèves cuites',90,7,12,0.5,150,''],['Pois cassés cuits',115,8,18,0.4,150,''],
 ['Lentilles corail cuites',115,9,18,0.5,150,''],['Edamame',120,11,7,5,100,''],['Lentilles crues',335,24,49,1.5,60,''],['Pois chiches en conserve égouttés',125,7,16,2.5,120,''],
 ['Protéines de soja texturées (sèches)',340,50,20,1.5,30,''],['Falafel',330,13,30,18,80,'4 falafels'],
 // Féculents
 ['Riz basmati cuit',125,3,27,0.4,150,'1 portion'],['Riz basmati cru',350,8,77,0.8,70,'1 portion'],['Pâtes complètes cuites',130,5.5,25,1,180,'1 portion'],
 ['Pâtes complètes crues',345,13,64,2.5,80,'1 portion'],['Pâtes fraîches cuites',165,6,30,2,180,''],['Gnocchis',160,4,33,0.5,200,'1 portion'],['Raviolis frais',230,9,32,7,200,''],
 ['Lasagnes bolognaise',140,7,13,6.5,300,'1 part'],['Semoule crue',360,12,73,1.5,70,''],['Boulgour cuit',110,3.5,22,0.5,150,''],['Boulgour cru',350,11,70,1.5,70,''],
 ['Quinoa cru',370,14,64,6,70,''],['Polenta cuite',70,1.6,15,0.3,150,''],['Nouilles de riz cuites',110,1.8,25,0.2,150,''],['Nouilles chinoises aux œufs cuites',140,5,26,2,150,''],
 ['Purée de pommes de terre',90,2,13,3.5,200,'1 portion'],['Pommes de terre crues',80,2,17,0.1,150,''],['Potatoes / pommes de terre rôties',150,2.5,22,6,150,''],['Frites au four',200,3,30,7,150,''],
 ['Patate douce crue',85,1.6,20,0.1,150,''],['Maïs doux en conserve',80,2.8,14,1.2,100,''],['Pain aux céréales',255,10,42,4.5,35,'1 tranche'],['Pain de seigle',230,7,45,1.5,35,'1 tranche'],
 ['Pain burger',290,9,50,6,75,'1 pain'],['Pain pita',270,9,53,1.5,70,'1 pita'],['Biscottes',400,11,72,6,10,'1 biscotte'],['Pain suédois / Wasa',340,10,60,2.5,12,'1 tranche'],
 ['Pain au chocolat',420,7,46,23,65,'1 pain au chocolat'],['Brioche',350,8.5,50,12,35,'1 tranche'],['Pancakes',230,6,33,8,50,'1 pancake'],
 ['Céréales chocolatées',390,8,77,4,30,'1 bol'],['Granola',450,9,62,17,45,'1 bol'],['Flocons d’avoine (porridge cuit à l’eau)',70,2.5,12,1.4,250,'1 bol'],['Farine de blé',345,10,72,1.2,30,''],
 ['Couscous (plat complet)',140,7,16,5,350,'1 assiette'],['Taboulé',170,4,22,7,150,''],['Chips',535,6,50,34,30,'1 petit sachet'],['Pop-corn salé',480,9,57,24,30,''],
 // Légumes
 ['Épinards cuits',25,3,1.5,0.5,150,''],['Poivron',28,1,5,0.3,100,''],['Aubergine cuite',30,1,4,0.5,150,''],['Chou-fleur cuit',25,2,2.5,0.3,150,''],['Petits pois cuits',75,5.5,10,0.5,150,''],
 ['Champignons de Paris',22,3,0.5,0.3,100,''],['Oignon',35,1.2,7,0.2,50,''],['Ail',130,6,25,0.5,5,'1 gousse'],['Poireau cuit',25,1.5,4,0.3,150,''],['Chou rouge',30,1.4,5,0.2,100,''],
 ['Haricots verts en conserve',22,1.5,3,0.1,150,''],['Betterave cuite',45,1.6,8.5,0.1,100,''],['Radis',15,0.8,2,0.1,50,''],['Céleri',18,1,2,0.3,100,''],['Courge / potiron cuit',25,1,4.5,0.1,150,''],
 ['Endive',17,1,2.5,0.1,100,''],['Asperges',25,2.5,2,0.2,150,''],['Artichaut cuit',40,2.5,6,0.2,100,''],['Brocoli cru',35,3,4,0.4,100,''],['Légumes pour couscous',30,1.2,5,0.3,200,''],
 ['Ratatouille',70,1.3,6,4.5,200,''],['Poêlée de légumes surgelée',50,2,6,1.5,200,''],['Soupe de légumes',35,1,5,1.2,300,'1 bol'],['Gaspacho',40,1,5,2,250,'1 bol'],['Tomates cerises',20,0.9,3,0.3,100,''],
 ['Salade composée (sans sauce)',40,2,5,1,200,''],['Cornichons',15,0.6,2,0.2,30,''],['Olives vertes',145,1.2,0.5,15,20,'5 olives'],['Olives noires',240,1.5,2,25,20,'5 olives'],
 // Fruits
 ['Poire',55,0.4,12,0.3,150,'1 poire'],['Pêche / nectarine',40,0.8,8.5,0.2,150,'1 fruit'],['Abricot',45,0.8,9,0.2,45,'1 abricot'],['Cerises',60,1,13,0.3,150,''],
 ['Melon',35,0.8,7,0.2,200,'1 tranche'],['Pastèque',32,0.6,7,0.2,250,'1 tranche'],['Ananas',50,0.5,11,0.2,150,''],['Mangue',65,0.7,14,0.4,150,''],['Clémentine',45,0.8,9,0.2,70,'1 clémentine'],
 ['Pamplemousse',35,0.7,7,0.1,200,'½ pamplemousse'],['Myrtilles',50,0.7,10,0.3,100,''],['Framboises',45,1.2,5,0.3,100,''],['Fruits rouges surgelés',45,1,7,0.3,100,''],['Prune',50,0.7,10,0.2,50,'1 prune'],
 ['Figue',70,0.8,15,0.3,50,'1 figue'],['Dattes sèches',290,2.5,65,0.4,8,'1 datte'],['Raisins secs',300,3,68,0.5,30,''],['Abricots secs',250,3,53,0.5,30,''],['Pruneaux',240,2.5,55,0.5,30,''],
 ['Compote sans sucre ajouté',55,0.3,12,0.2,100,'1 gourde'],['Compote sucrée',80,0.3,19,0.2,100,'1 pot'],['Citron',30,0.8,3,0.3,60,''],['Fruits au sirop égouttés',70,0.4,17,0.1,120,''],['Noix de coco râpée',650,6,7,63,10,''],
 // Laitiers
 ['Lait entier',65,3.3,4.7,3.6,250,'1 verre'],['Lait écrémé',34,3.4,4.8,0.1,250,'1 verre'],['Lait d’avoine',45,0.8,7,1.5,250,'1 verre'],['Lait de soja',40,3.3,2,2,250,'1 verre'],
 ['Lait d’amande',20,0.5,2,1.2,250,'1 verre'],['Yaourt grec',125,5.5,4,10,150,'1 pot'],['Yaourt 0 %',45,4.5,6,0.1,125,'1 pot'],['Yaourt aux fruits',95,3.5,14,2.5,125,'1 pot'],
 ['Yaourt à boire',75,3,12,1.5,250,'1 bouteille'],['Fromage blanc 3 %',75,7,4,3.2,100,''],['Petit-suisse',110,9,4,6.5,60,'1 petit-suisse'],['Faisselle',70,6,4,3,100,''],
 ['Skyr aux fruits',80,9,10,0.2,150,'1 pot'],['Yaourt protéiné (type HiPro)',55,10,3.5,0.2,160,'1 pot'],['Crème dessert chocolat',130,3.3,20,3.5,125,'1 pot'],['Riz au lait',130,3.3,21,3.5,125,'1 pot'],
 ['Crème fraîche épaisse 30 %',300,2.3,3,30,15,'1 c. à soupe'],['Crème fraîche légère 15 %',160,2.8,4,15,15,'1 c. à soupe'],['Crème liquide 30 %',290,2,3,30,20,''],
 ['Comté',410,28,0,33,30,'1 portion'],['Cheddar',399,24.7,1.2,32.6,30,'1 tranche'],['Gruyère râpé',390,28,0,31,20,''],['Parmesan',400,33,0,29,10,'1 c. à soupe'],['Chèvre (bûche)',300,18,1,25,30,'1 rondelle'],['Feta',265,16,1,21,30,''],
 ['Raclette (fromage)',340,24,0.5,27,50,'1 tranche'],['Brie',330,20,0.5,28,30,''],['Roquefort',370,20,0,32,30,''],['Mozzarella light',165,18,1,10,60,''],['Ricotta',140,8,4,10,50,''],
 ['Cottage cheese',100,11,3.5,4.5,100,''],['Fromage frais (type Saint Moret)',230,6.5,3,21,20,''],['Fromage fondu en tranches',270,13,6,21,20,'1 tranche'],['Fromage à tartiner allégé',150,10,5,10,20,''],
 ['Glace vanille',200,3.5,24,10,60,'1 boule'],['Sorbet',130,0.3,31,0.2,60,'1 boule'],
 // Matières grasses, sauces, condiments
 ['Huile de colza',900,0,0,100,10,'1 c. à soupe'],['Huile de tournesol',900,0,0,100,10,'1 c. à soupe'],['Margarine',540,0.2,0.5,60,10,''],['Beurre demi-sel',735,0.7,0.6,81,10,'1 noisette'],
 ['Mayonnaise',700,1.2,1.5,77,15,'1 c. à soupe'],['Mayonnaise allégée',300,1,6,30,15,'1 c. à soupe'],['Ketchup',110,1.2,25,0.2,15,'1 c. à soupe'],['Moutarde',150,7,5,11,5,'1 c. à café'],
 ['Vinaigrette',450,0.5,4,47,15,'1 c. à soupe'],['Sauce soja',60,8,6,0.1,10,'1 c. à soupe'],['Sauce tomate',55,1.5,7,2,100,''],['Pesto',400,5,6,40,20,''],['Sauce barbecue',160,1,37,0.5,15,''],
 ['Sauce béchamel',120,3.5,9,8,50,''],['Sauce bolognaise',95,5,6,5.5,150,''],['Sauce carbonara',110,3,5,8.5,100,''],['Lait de coco',190,2,3,19,50,''],['Vinaigre balsamique',100,0.5,20,0,10,''],
 ['Tahini (purée de sésame)',600,18,10,55,15,'1 c. à soupe'],['Purée d’amande',620,22,7,54,15,'1 c. à soupe'],['Pâte à tartiner chocolat noisette',540,6,57,31,15,'1 c. à soupe'],['Confiture',245,0.4,60,0.1,15,'1 c. à soupe'],
 ['Sirop d’érable',260,0,67,0,15,''],['Sucre roux',390,0,98,0,5,''],
 // Oléagineux, graines
 ['Noix de cajou',590,18,27,46,30,'1 poignée'],['Noisettes',650,15,7,62,30,'1 poignée'],['Cacahuètes grillées',610,26,10,50,30,'1 poignée'],['Pistaches',600,21,18,46,30,''],
 ['Graines de chia',490,17,8,31,15,'1 c. à soupe'],['Graines de lin',530,18,2,42,10,''],['Graines de courge',570,30,5,46,15,''],['Graines de tournesol',600,21,11,51,15,''],['Mélange de fruits secs',480,13,40,30,30,''],
 // Sucré, biscuits, snacks
 ['Biscuits secs (type petit beurre)',440,7,75,12,8,'1 biscuit'],['Cookies',490,5.5,63,24,20,'1 cookie'],['Barre de céréales',400,6,68,11,25,'1 barre'],['Barre protéinée',360,30,35,12,60,'1 barre'],
 ['Barre chocolatée (type Mars)',450,4,68,17,45,'1 barre'],['Chocolat au lait',540,7,57,31,20,'2 carreaux'],['Chocolat blanc',550,6,59,32,20,''],['Bonbons',350,3,85,0.2,20,''],
 ['Gâteau au chocolat',420,6,50,22,80,'1 part'],['Madeleine',450,6,55,23,25,'1 madeleine'],['Quatre-quarts',430,6,50,23,40,'1 tranche'],['Tarte aux pommes',260,3,35,12,120,'1 part'],
 ['Crêpe au sucre',300,7,46,9,60,''],['Gaufre',400,6,48,20,40,''],['Pain d’épices',330,4,74,1.5,30,'1 tranche'],['Viennoiserie (moyenne)',410,7.5,46,21,60,''],['Speculoos',480,5,72,19,6,'1 biscuit'],
 ['Crackers',470,9,65,19,25,''],['Galette de maïs soufflé',380,8,80,3,8,'1 galette'],['Chips de légumes',500,5,50,30,30,''],
 // Plats, fast-food
 ['Burger (fast-food)',250,13,26,10,200,'1 burger'],['Cheeseburger',265,14,28,11,120,'1 cheeseburger'],['Sandwich jambon beurre',260,11,32,10,200,'1 sandwich'],['Croque-monsieur',260,14,20,14,150,'1 croque'],
 ['Quiche lorraine',260,9,18,17,150,'1 part'],['Tarte salée aux légumes',220,6,19,13,150,'1 part'],['Pizza margherita',240,10,31,8,150,'1 part'],['Pizza 4 fromages',280,12,28,13,150,'1 part'],
 ['Hachis parmentier',130,7,10,7,300,'1 assiette'],['Gratin dauphinois',140,3.5,12,8.5,200,''],['Chili con carne',110,8,9,4.5,300,'1 assiette'],['Poulet curry riz',140,9,17,4,350,'1 assiette'],
 ['Paella',150,9,17,5,350,'1 assiette'],['Tajine de poulet',120,10,8,5,350,'1 assiette'],['Blanquette de veau',130,12,4,7,300,'1 assiette'],['Choucroute garnie',150,8,3,12,350,'1 assiette'],
 ['Sushi (moyenne)',150,6,28,1.5,30,'1 pièce'],['Maki',145,4,28,1,25,'1 maki'],['Nem / rouleau de printemps',230,8,22,12,60,'1 nem'],['Salade César',150,9,6,10,250,''],
 ['Tacos (fast-food)',260,11,25,13,350,'1 tacos'],['Kebab complet (sandwich)',240,12,22,12,350,'1 kebab'],['Wrap poulet',220,11,24,8,200,'1 wrap'],['Soupe miso',30,2,3,1,250,'1 bol'],
 ['Pâtes bolognaise',150,7,20,4.5,350,'1 assiette'],['Pâtes carbonara',190,8,20,9,350,'1 assiette'],['Risotto',150,4,22,5,300,'1 assiette'],['Riz cantonais',160,6,22,5,300,'1 assiette'],
 // Boissons
 ['Café noir',2,0.1,0,0,150,'1 tasse'],['Thé sans sucre',1,0,0.2,0,250,'1 tasse'],['Café au lait',30,1.6,2.5,1.5,250,'1 bol'],['Cappuccino',45,2.5,4,2,200,'1 tasse'],
 ['Chocolat chaud',80,3.3,11,2.5,250,'1 bol'],['Soda light / zéro',1,0,0,0,330,'1 canette'],['Jus de pomme',45,0.1,11,0.1,200,'1 verre'],['Smoothie',55,0.6,12,0.2,250,'1 bouteille'],
 ['Boisson énergisante',45,0,11,0,250,'1 canette'],['Vin blanc',80,0.1,1,0,125,'1 verre'],['Champagne',80,0.2,1.5,0,100,'1 flûte'],['Cidre',40,0,4,0,250,''],['Pastis / apéritif anisé',270,0,2.5,0,20,'1 dose'],
 ['Boisson isotonique',25,0,6,0,500,'1 bouteille'],['Lait chocolaté',75,3.2,11,1.5,250,'1 verre'],['Shaker protéiné (whey + eau)',45,9,1,0.5,330,'1 shaker'],
];

/* ---------- Produits de supermarché courants (drive) : ajoutés à la suite, les numéros des aliments existants ne bougent pas.
   [nom, kcal, prot, gluc, lip, portion, libellé, autres noms possibles (marques, variantes)] ---------- */
window.ALIM = window.ALIM.concat([
 // Crèmerie
 ['Skyr aromatisé',80,9,10,0.2,140,'1 pot','vanille fraise citron myrtille framboise mangue coco siggis'],['Skyr à boire',65,8,7,0.3,250,'1 bouteille','boire drink'],
 ['Yaourt brassé nature',80,3.8,6,4.5,125,'1 pot','velouté veloute bulgare'],['Yaourt aromatisé',85,3.6,13,1.5,125,'1 pot','vanille fraise abricot citron'],
 ['Yaourt de brebis',95,5,4.5,6,125,'1 pot','brebis'],['Yaourt au soja',50,4,2.5,2.3,100,'1 pot','sojasun soja vegetal'],['Yaourt à la grecque sucré',140,4,14,8,150,'1 pot','grecque'],
 ['Lait fermenté à boire (type Actimel)',75,2.7,12,1.5,100,'1 bouteille','actimel'],['Kéfir',55,3.3,4.5,2.5,250,'1 verre','kefir'],
 ['Crème dessert vanille',120,3,19,3,125,'1 pot','danette caramel'],['Liégeois chocolat',150,3,20,6,100,'1 pot','liegeois cafe'],['Mousse au chocolat',190,4.5,22,9,60,'1 pot','mousse'],
 ['Flan caramel',110,3,18,2.5,100,'1 pot','flanby creme caramel'],['Panna cotta',230,3,22,14,100,'1 pot',''],['Tiramisu',280,5,28,16,100,'1 pot',''],['Île flottante',130,4.5,18,4,120,'1 pot','ile flottante'],
 ['Semoule au lait',120,3.5,19,3,100,'1 pot',''],['Crème liquide légère 12 %',140,2.5,4,12,20,'1 c. à soupe','crème cuisine legere'],
 ['Emmental râpé',380,28,0,30,30,'','rape gruyere'],['Mozzarella râpée',290,22,2,22,30,'','rapee pizza'],['Mini fromage (type Babybel)',320,22,0,26,22,'1 mini','babybel'],
 ['Fromage fondu en portions (type Vache qui rit)',240,10,7,19,16,'1 portion','vache qui rit kiri apericube'],['Coulommiers',300,20,0.5,24,30,'1 portion',''],
 ['Saint-Nectaire',340,23,0,28,30,'1 portion','nectaire'],['Cantal',380,24,0,31,30,'1 portion',''],['Tomme',340,24,0,27,30,'1 portion','savoie'],['Morbier',340,23,0,27,30,'1 portion',''],
 ['Munster',330,21,0,27,30,'1 portion',''],['Bleu (fromage)',350,20,0,30,30,'1 portion','auvergne fourme ambert'],['Gouda',360,25,0,28,30,'1 portion','edam maasdam leerdammer'],
 ['Mascarpone',430,4.5,4,44,30,'',''],['Burrata',230,11,2,20,125,'1 burrata',''],['Fromage de chèvre frais',200,11,3,16,30,'','chevre'],['Fromage de brebis',400,25,0,33,30,'1 portion','ossau iraty'],
 ['Halloumi',320,22,2,25,50,'',''],['Reblochon',330,20,0,28,30,'1 portion',''],['Fromage blanc nature',75,7,4,3.5,100,'','faisselle'],
 // Traiteur, apéritif
 ['Bruschetta',250,8,30,10,40,'1 toast','bruschette toast'],['Préparation pour bruschetta (bocal)',110,1.5,7,8,30,'1 c. à soupe','bruschetta tartinade sauce'],
 ['Tapenade',300,2,3,31,15,'1 c. à soupe',''],['Guacamole',150,1.5,6,13,30,'',''],['Tzatziki',110,4,4,8.5,30,'',''],['Caviar d’aubergine',150,1.5,7,13,30,'','aubergine'],
 ['Tarama',480,6,5,50,20,'','taramasalata'],['Rillettes de thon ou de saumon',300,12,3,27,30,'','rillette thon saumon sardine'],['Terrine',250,15,3,20,30,'','pate campagne'],
 ['Mousse de canard',320,10,4,30,30,'','foie'],['Foie gras',460,7,3,47,40,'',''],['Jambon de volaille',110,20,1.5,2.5,30,'1 tranche','poulet dinde'],
 ['Rôti de porc cuit (tranches)',160,25,1,6.5,30,'1 tranche','roti'],['Saucisson cuit à l’ail',280,14,2,24,30,'','ail'],['Mortadelle',300,15,1,27,20,'1 tranche',''],
 ['Coppa',380,28,1,30,10,'1 tranche',''],['Bresaola',160,33,0.5,3,10,'1 tranche','viande grisons'],['Pancetta',380,15,0.5,35,10,'1 tranche',''],['Jambon fumé (type Speck)',300,28,0.5,21,15,'1 tranche','speck'],
 ['Salami',400,22,1.5,34,10,'1 tranche','rosette'],['Andouillette',210,18,1,15,150,'1 andouillette',''],['Boudin noir',280,12,2,25,100,'1 boudin',''],['Boudin blanc',250,11,4,21,100,'1 boudin',''],
 ['Saucisse de Morteau',330,16,1,29,100,'','montbeliard fumee'],['Saucisse de volaille',220,14,2,17,50,'1 saucisse','poulet'],['Saucisses cocktail',300,12,2,27,10,'1 saucisse','cocktail'],
 ['Tuiles salées (type Pringles)',520,5,52,32,30,'1 poignée','pringles tuile'],['Biscuits apéritif soufflés',520,11,50,30,30,'1 poignée','curly crackers soufflé apero monster munch'],
 ['Biscuits salés (type TUC)',480,8,64,21,25,'5 biscuits','tuc'],['Bretzels',380,10,75,4,30,'',''],['Samoussa',250,6,25,14,50,'1 samoussa','samosa'],['Gyoza',200,7,28,6,25,'1 gyoza','ravioli asiatique'],
 // Viandes et poissons crus (drive)
 ['Filet de poulet cru',110,23.5,0,1.5,120,'1 filet','blanc escalope aiguillette'],['Pilons de poulet',180,18,0,12,100,'1 pilon','pilon'],['Ailes de poulet',200,18,0,14,50,'1 aile','wings aile'],
 ['Poulet entier cru',160,19,0,9.5,200,'',''],['Pavé de bœuf',125,22,0,4,150,'1 pavé','rumsteck rumsteak steak'],['Côte de bœuf',220,19,0,16,300,'',''],
 ['Bœuf à braiser',160,20,0,9,200,'','pot feu paleron joue'],['Carpaccio de bœuf',120,21,0,4,100,'','carpaccio'],['Tartare de bœuf',150,20,1,7,150,'1 tartare','tartare'],
 ['Côtelettes d’agneau',280,17,0,24,100,'','agneau'],['Escalope de veau crue',110,22,0,2,120,'1 escalope','veau'],['Échine de porc',220,18,0,16,150,'','echine'],
 ['Poitrine de porc',300,15,0,27,100,'','poitrine'],['Travers de porc',290,17,0,25,200,'','ribs travers'],['Brandade de morue',150,8,10,8,300,'',''],
 ['Pavé de saumon cru',200,20,0,13,125,'1 pavé','saumon'],['Filet de colin cru',75,17,0,0.8,120,'1 filet','lieu colin merlu'],['Hareng fumé',220,17,0,17,50,'','hareng'],
 ['Anchois',180,25,0,9,20,'',''],['Truite fumée',150,23,0,6.5,40,'1 tranche',''],['Bâtonnets de poisson pané',200,12,18,9,30,'1 bâtonnet','colin pane'],
 ['Maquereau au vin blanc',180,15,3,12,125,'1 boîte',''],['Panga',75,15,0,1.5,150,'1 filet','tilapia'],['Gambas',90,20,0,1,100,'','gambas'],
 // Plats préparés
 ['Gratin de pâtes',150,7,15,7,300,'',''],['Cassoulet',130,8,10,6.5,400,'1 assiette',''],['Petit salé aux lentilles',120,8,10,5,400,'1 assiette','petit sale'],
 ['Raviolis en conserve',90,3.5,13,2.5,400,'1 assiette','ravioli bolognaise boite'],['Lentilles cuisinées',100,6,12,3,300,'',''],['Tartiflette',180,8,12,11,300,'',''],
 ['Salade de pâtes',180,5,20,9,200,'',''],['Salade piémontaise',160,4,13,10,200,'','piemontaise'],['Céleri rémoulade',140,1.5,4,13,100,'','celeri'],
 ['Carottes râpées',80,0.8,7,5,100,'','carotte rapee'],['Coleslaw',140,1,8,11,100,'',''],['Sandwich poulet crudités',230,11,26,8,200,'1 sandwich','sandwich'],
 ['Pizza jambon fromage',230,11,27,8,150,'1 part','reine regina royale'],['Pizza chorizo',260,11,28,11,150,'1 part',''],['Tarte flambée',260,9,27,13,150,'1 part','flammekueche flammenkuche'],
 ['Feuilleté salé (friand)',330,8,25,22,100,'1 friand','friand'],['Hot-dog',260,9,27,13,150,'1 hot-dog',''],['Quenelles',190,6,14,12,100,'1 quenelle',''],
 ['Tortellini',280,11,40,8,125,'','tortelloni cappelletti'],['Nouilles instantanées',450,9,60,19,70,'1 sachet','ramen yum'],['Croquettes de pommes de terre',190,2.5,25,9,150,'',''],
 ['Pommes noisettes',200,2.5,27,9,150,'',''],['Épinards à la crème',70,3,4,4,200,'',''],['Soupe en brique',40,1,5,1.5,300,'1 bol','veloute mouline'],
 // Épicerie
 ['Blé précuit (type Ebly)',350,12,70,2,80,'1 portion','ebly'],['Petits pois carottes',60,3.5,8,0.5,200,'',''],['Champignons en conserve',20,2,1,0.3,100,'','emince'],
 ['Haricots à la sauce tomate',85,5,13,0.5,200,'','baked beans'],['Coulis de tomate',30,1.3,5,0.3,100,'','passata'],['Sauce arrabbiata',60,1.5,8,2,100,'',''],
 ['Sauce curry',100,1.5,10,6,50,'',''],['Sauce samouraï / algérienne',450,1,10,45,20,'','samourai algerienne biggy andalouse burger'],['Bouillon cube',250,10,20,15,10,'1 cube','bouillon'],
 ['Céréales fourrées',450,7,67,16,30,'1 bol','tresor fourre'],['Pain de mie complet',250,9,42,4,25,'1 tranche',''],['Pain au lait',340,9,55,9,35,'1 pain',''],
 ['Cacao en poudre sucré',380,5,82,3,15,'1 c. à soupe','nesquik poulain chocolat'],['Biscuits fourrés chocolat',470,6,68,19,15,'1 biscuit','prince pepito fourre'],
 ['Palets bretons',510,6,60,27,10,'1 palet','galettes bretonnes'],['Sablés',490,6,65,22,10,'1 sablé',''],['Gaufrettes',520,5,62,28,10,'1 gaufrette',''],
 ['Barquettes',380,4.5,76,6,15,'1 barquette',''],['Brownie',430,5,52,22,40,'',''],['Muffin',400,5,50,20,75,'1 muffin',''],['Financier',430,6,45,25,30,'1 financier',''],
 ['Cake aux fruits',380,5,55,15,40,'1 tranche','cake'],['Donut',420,6,48,22,60,'1 donut','doughnut beignet'],['Éclair au chocolat',260,6,30,13,80,'1 éclair','eclair'],
 ['Tarte au citron',340,4,45,16,100,'1 part',''],['Flan pâtissier',200,4,30,7,100,'1 part','flan'],['Macaron',420,7,60,17,12,'1 macaron',''],['Chouquettes',390,9,45,19,10,'1 chouquette',''],['Galette des rois',450,7,45,27,100,'1 part','frangipane'],
 ['Rocher praliné',570,7,48,38,12,'1 rocher','ferrero praline'],['Pâte de fruits',300,0.3,75,0,15,'1 pâte',''],['Pâte feuilletée',400,5.5,38,25,230,'','feuilletee'],
 ['Pâte brisée',420,6,44,24,230,'','brisee'],['Pâte à pizza',270,7.5,50,4,260,'',''],['Pâtes à lasagnes',355,12.5,71,1.5,100,'','feuilles'],
 // Surgelés
 ['Bâtonnet glacé chocolat',330,4,30,21,70,'1 bâtonnet','magnum esquimau'],['Cône glacé',300,4,36,15,70,'1 cône','cornetto'],['Crème glacée chocolat',220,4,26,11,60,'1 boule',''],
 // Fruits, légumes
 ['Mâche',20,2,1.5,0.4,50,'','mache'],['Roquette',25,2.6,2,0.7,50,'',''],['Chou blanc',25,1.3,4,0.2,100,'','chou'],['Chou de Bruxelles',40,3.4,5,0.4,100,'','bruxelles'],
 ['Navet',20,0.8,4,0.1,100,'',''],['Fenouil',20,1.2,3,0.2,100,'',''],['Panais',70,1.2,15,0.3,100,'',''],['Courge butternut',45,1,10,0.1,150,'','butternut'],['Échalote',70,2.5,15,0.1,20,'','echalote'],
 ['Gingembre',80,1.8,15,0.8,5,'',''],['Persil, herbes fraîches',40,3,3,0.8,5,'','persil coriandre basilic ciboulette menthe'],['Citron vert',30,0.7,8,0.2,60,'1 citron','lime'],
 ['Grenade',80,1.7,14,1.2,100,'',''],['Litchis',70,0.8,16,0.4,100,'',''],['Kaki',70,0.6,17,0.2,150,'1 kaki',''],['Fruit de la passion',97,2.2,13,0.7,30,'1 fruit','passion'],
 // Boissons
 ['Thé glacé',20,0,4.7,0,330,'1 canette','ice tea lipton fuze'],['Eau minérale',0,0,0,0,250,'1 verre','eau cristaline evian volvic vittel badoit perrier gazeuse source'],
 ['Eau aromatisée',20,0,4.8,0,500,'1 bouteille',''],['Limonade',40,0,10,0,250,'1 verre',''],['Sirop à diluer',260,0,65,0,20,'1 dose','grenadine menthe teisseire'],
 ['Jus multifruits',50,0.4,11,0.1,200,'1 verre','multifruit'],['Nectar de fruits',55,0.3,13,0.1,200,'1 verre','nectar'],['Bière sans alcool',25,0.3,5,0,250,'1 demi',''],
 ['Vin rosé',80,0.1,1,0,125,'1 verre','rose'],['Alcool fort (whisky, rhum, vodka)',230,0,0,0,30,'1 dose','whisky rhum vodka gin'],['Kombucha',15,0,3.5,0,330,'1 bouteille',''],
 ['Boisson protéinée',60,8,5,0.5,300,'1 bouteille','hipro proteine lait proteine'],['Café en capsules ou moulu',2,0.1,0,0,150,'1 tasse','capsule dosette moulu grain nespresso'],
]);

/* ---------- Boucherie, volailles, abats, charcuterie, gibier, poissonnerie (2026-12-15) : ajoutés à la suite, les numéros existants ne bougent pas.
   Valeurs moyennes pour 100 g (ordre de grandeur de la table Ciqual de l'Anses), viande crue sauf si « cuit » est écrit. ---------- */
window.ALIM = window.ALIM.concat([
 // Saucisses
 ['Saucisse aux herbes',265,15,1,22,100,'1 saucisse','herbe fines herbes persil ciboulette boucherie artisanale'],['Saucisse fraîche (boucherie)',260,15,0.5,22,100,'1 saucisse','fraiche chair pur porc boucher nature'],
 ['Saucisse de Toulouse crue',250,16,0.5,20.5,100,'1 saucisse','toulouse'],['Chipolata crue',250,14,1,21,50,'1 chipolata','chipo chipos'],['Merguez crue',280,15,1,24,50,'1 merguez','mouton boeuf'],
 ['Saucisse fumée (type Montbéliard)',290,14,1,26,120,'1 saucisse','montbeliard fumee'],['Saucisse au fromage',300,15,2,26,100,'1 saucisse','comte emmental raclette fromage'],
 ['Saucisse aux oignons ou aux poivrons',245,14,3,20,100,'1 saucisse','oignon poivron provencale piment espelette'],['Saucisse de veau',235,14,1,19.5,100,'1 saucisse','veau'],
 ['Saucisse de bœuf',260,16,1,21,100,'1 saucisse','boeuf halal'],['Saucisse de Francfort',270,12,1.5,24,50,'1 saucisse','francfort hot dog viennoise'],
 ['Diots de Savoie',280,15,1,24,100,'1 diot','diot savoie'],['Saucisson à cuire (type Lyon)',290,15,1,25,100,'','lyon pistache cuire'],['Cervelas',250,12,1.5,22,100,'1 cervelas','strasbourg'],
 ['Bratwurst',280,13,1,25,100,'1 saucisse','allemande grill'],['Chair à saucisse',270,14,0.5,24,100,'','farce farci chair'],['Crépinette',260,14,1,22,100,'1 crépinette','crepinette'],
 ['Saucisse végétale',220,14,8,14,80,'1 saucisse','vegetale veggie vegan'],
 // Porc
 ['Rôti de porc cru',150,21,0,7,150,'','longe filet roti'],['Filet mignon de porc cru',115,21,0,3.5,120,'','filet mignon'],['Côte de porc crue',190,19,0,12.5,150,'1 côte','cote premiere filet'],
 ['Escalope de porc crue',115,22,0,3,120,'1 escalope','escalope'],['Sauté de porc cru',165,20,0,9.5,150,'','saute palette epaule cubes'],['Jarret de porc cuit',210,25,0,12,200,'','jarret jambonneau'],
 ['Palette de porc demi-sel cuite',230,20,0.5,17,200,'','palette demi sel fumee'],['Petit salé (demi-sel) cuit',290,20,0,23,150,'','petit sale demi sel'],['Joue de porc',150,20,0,8,150,'','joue joues'],
 ['Pied de porc cuit',210,20,0,14,100,'','pied pieds'],['Poitrine fumée en tranches',330,15,0.5,30,20,'1 tranche','poitrine fumee ventreche'],['Jambon blanc à l’os',140,20,0.5,6.5,40,'1 tranche','os torchon superieur'],
 ['Jambon blanc découenné dégraissé',110,21,0.5,3,40,'1 tranche','decouenne degraisse'],['Jambon persillé',130,18,1,6,60,'','persille'],
 // Bœuf
 ['Faux-filet cru',170,21,0,9.5,180,'1 tranche','faux filet contre filet'],['Filet de bœuf cru',130,21,0,5,150,'1 tournedos','tournedos chateaubriand filet'],
 ['Entrecôte crue',200,20,0,13,200,'1 entrecôte','entrecote'],['Bavette, onglet, hampe crus',140,21,0,6,150,'1 pièce','bavette onglet hampe'],['Rôti de bœuf cru',140,22,0,5.5,150,'','roti'],
 ['Steak haché 10 % cru',170,20,0,10,100,'1 steak','steak hache 10'],['Steak haché 15 % cuit',230,26,0,14,85,'1 steak','steak hache 15'],['Bœuf haché 20 % cuit',265,25,0,18,85,'1 steak','steak hache 20'],
 ['Bœuf pour fondue ou brochettes',130,21,0,5,150,'','fondue brochette brochettes'],['Pot-au-feu (plat)',110,10,5,5,350,'1 assiette','pot au feu'],['Langue de bœuf cuite',230,18,0,17,100,'','langue'],
 ['Joue de bœuf cuite',180,29,0,7,150,'','joue joues'],['Queue de bœuf cuite',260,25,0,17,150,'','queue'],
 // Haché, préparations bouchères
 ['Viande hachée porc et bœuf',240,17,0,19,100,'','hache porc boeuf melange farce'],['Viande hachée de veau',160,20,0,9,100,'','veau hache'],['Viande hachée d’agneau',250,17,0,20,100,'','agneau hache'],
 ['Viande hachée de volaille',150,20,0,8,100,'','hache poulet dinde volaille'],['Boulettes de viande crues (kefta)',230,17,3,16,100,'','kefta boulette boulettes'],
 ['Paupiette de veau ou de dinde',220,15,3,17,120,'1 paupiette','paupiette paupiettes'],['Brochettes de viande marinées',170,19,2,9.5,100,'1 brochette','brochette brochettes marinee'],
 ['Burger boucher (steak façon bouchère)',220,18,1,16,125,'1 steak','facon bouchere burger'],['Steak haché de veau',170,19,0.5,10,100,'1 steak','veau'],
 // Veau
 ['Rôti de veau cuit',165,29,0,5.5,120,'','roti'],['Sauté de veau cru',140,20,0,6.5,150,'','saute blanquette tendron epaule'],['Côte de veau crue',130,20,0,5.5,200,'1 côte','cote'],
 ['Osso-buco cru',130,20,0,5,250,'1 tranche','osso buco jarret'],['Foie de veau cuit',160,24,4,5,120,'1 tranche','foie'],
 // Agneau, mouton
 ['Gigot d’agneau cru',180,19,0,11.5,150,'1 tranche','gigot'],['Épaule d’agneau crue',220,17,0,17,150,'','epaule navarin saute collier mouton'],['Souris d’agneau cuite',230,26,0,14,300,'1 souris','souris'],
 // Volailles
 ['Cuisse de poulet crue (avec peau)',175,18,0,11.5,200,'1 cuisse','cuisse haut de cuisse'],['Haut de cuisse de poulet cuit (sans peau)',190,26,0,9.5,120,'1 haut de cuisse','haut de cuisse'],
 ['Poulet fermier rôti',220,25,0,13,150,'1 portion','fermier label'],['Escalope de dinde cuite',140,29,0,2.5,120,'1 escalope','escalope'],['Rôti de dinde cru',110,22,0,2.5,150,'','roti'],
 ['Sauté ou cuisse de dinde',120,20,0,4.5,150,'','saute cuisse osso buco'],['Magret de canard cru',230,19,0,17,175,'½ magret','magret'],['Cuisse de canard confite',280,20,0,22,250,'1 cuisse','confit confite cuisse'],
 ['Aiguillettes de canard',125,21,0,4.5,100,'','aiguillette'],['Pintade',150,21,0,7,200,'','pintade'],['Caille',190,20,0,12,150,'1 caille','caille cailles'],['Coquelet',170,19,0,10,300,'½ coquelet','coquelet'],
 ['Chapon ou oie rôti',230,25,0,14,150,'','chapon oie'],['Lapin cru',135,21,0,5.5,200,'','lapin rable cuisse'],['Escalope de poulet panée',230,17,13,12,120,'1 escalope','pane panee schnitzel'],
 ['Poulet mariné (tandoori, citron…)',140,20,2,6,120,'','marine tandoori citron'],['Émincés de poulet cuits',150,28,1,3.5,100,'','emince eminces lamelles'],
 ['Gésiers de volaille confits',165,27,0,6.5,60,'','gesier gesiers'],['Cœurs de poulet',160,16,0.5,10,100,'','coeur coeurs'],['Foie de volaille cru',120,18,1,5,100,'','foie foies'],
 // Abats
 ['Foie de bœuf ou de génisse cuit',170,27,5,5,120,'1 tranche','foie genisse'],['Rognons cuits',150,25,0.5,5.5,120,'','rognon rognons'],['Ris de veau cuit',160,24,0,7,120,'','ris'],
 ['Tripes',100,14,1,4.5,250,'1 portion','tripe mode de caen tablier'],['Cœur de bœuf cuit',160,28,0,5,120,'','coeur'],['Tête de veau',180,17,0,12,150,'','tete'],
 ['Andouille (Vire, Guémené)',210,20,1,14,30,'2 tranches','andouille vire guemene'],
 // Charcuterie
 ['Rosette ou saucisson pur porc',400,24,1,34,10,'1 rondelle','rosette jesus saucisson'],['Saucisse sèche',410,26,2,33,10,'','seche fuet'],['Lomo',260,40,1,11,10,'1 tranche','lomo'],
 ['Fromage de tête',200,16,1,15,60,'','tete museau'],['Pâté en croûte',330,11,20,23,60,'1 tranche','croute'],['Pâté de foie',320,12,3,29,30,'','foie'],['Rillons',380,20,0,33,50,'','rillauds rillons'],
 ['Grattons',550,30,0,48,20,'','grattons'],['Lard salé',450,13,0,45,30,'','lard paysan gras'],
 // Gibier
 ['Chevreuil ou cerf',130,22,0,4,150,'','chevreuil cerf biche gibier'],['Sanglier',160,22,0,7.5,150,'','sanglier gibier civet'],
 // Poissonnerie
 ['Lieu noir cru',80,18,0,0.8,150,'1 filet','lieu'],['Merlan cru',80,18,0,0.7,150,'1 filet','merlan'],['Églefin (haddock)',80,18,0,0.6,150,'','eglefin haddock'],
 ['Sole',85,17,0,1.5,150,'1 filet','sole limande carrelet plie'],['Bar ou dorade crus',110,19,0,3.5,150,'1 filet','bar loup dorade daurade'],['Lotte',75,16,0,1,150,'','lotte baudroie'],
 ['Raie',90,20,0,0.8,200,'1 aile','raie'],['Thon cru',125,25,0,2.5,150,'1 pavé','albacore listao'],['Espadon',120,20,0,4.5,150,'1 tranche','espadon'],
 ['Maquereau frais',190,19,0,12.5,150,'1 filet','maquereau'],['Sardines fraîches',140,20,0,6.5,100,'','sardine'],['Saumon cuit',200,25,0,11,125,'1 pavé','saumon'],
 ['Cabillaud cuit',100,22,0,0.8,150,'1 dos','dos cabillaud morue'],['Huîtres',75,9,4,2,100,'6 huîtres','huitre huitres'],['Bulots cuits',100,20,2,1,100,'','bulot bulots'],
 ['Crabe (chair)',90,18,0.5,1.5,100,'','crabe tourteau'],['Langoustines cuites',90,19,0.5,1,150,'','langoustine'],['Seiche ou poulpe cuits',100,18,2,1.5,150,'','seiche poulpe encornet'],
 ['Sardines à la tomate',180,16,2,12,120,'1 boîte','sardine tomate'],['Thon à la catalane / cuisiné',130,12,5,7,140,'1 boîte','catalane cuisine'],
]);

/* ---------- Boulangerie, pâtisserie et boucherie de France et des pays voisins (2026-12-16) : ajoutés à la suite, les numéros existants ne bougent pas.
   Spécialités absentes de la table Ciqual (chargée à part, aliments-ciqual.js). Valeurs moyennes estimées pour 100 g, d'après les produits proches de la table Ciqual. ---------- */
window.ALIM = window.ALIM.concat([
 // Boulangerie
 ['Pain d’épeautre',250,9.5,45,2.5,40,'1 tranche','epeautre boulangerie'],['Pain aux noix',300,9.5,45,9,40,'1 tranche','noix boulangerie'],['Pain aux olives',275,8,46,6.5,40,'1 tranche','olive olives boulangerie'],
 ['Pain aux figues',285,8,55,3.5,40,'1 tranche','figue figues boulangerie'],['Baguette viennoise',330,9,52,9.5,50,'1/5 de baguette','viennois pain viennois boulangerie'],['Ciabatta',265,9,50,3,80,'1 pain','pain italien'],
 ['Brioche tressée',360,8.5,50,13.5,50,'1 tranche','tresse tressee brioche'],['Pain suisse (viennoiserie)',390,7,47,19,90,'1 pain suisse','suisse brioche suisse chocolat'],['Torsade au chocolat',400,7,47,20,90,'1 torsade','tresse chocolat viennoiserie'],
 ['Feuilleté saucisse',340,9,25,23,100,'1 feuilleté','friand saucisse roule'],['Club sandwich',230,11,22,11,200,'1 sandwich','club'],
 // Pâtisserie
 ['Tarte au citron meringuée',300,4,46,11,120,'1 part','meringuee citron'],['Religieuse',280,5,34,13.5,90,'1 religieuse','religieuse cafe chocolat'],['Tarte tropézienne',350,6,40,18,120,'1 part','tropezienne'],
 ['Merveilleux',440,4,45,27,60,'1 merveilleux','meringue chantilly'],['Tartelette aux framboises',280,3.5,33,14.5,90,'1 tartelette','framboise framboises'],['Tarte aux pralines',420,5,58,19,100,'1 part','praline pralines rose lyon'],
 ['Kouglof',370,7,48,16,70,'1 part','kougelhopf kugelhopf alsace'],['Palmier (biscuit feuilleté)',540,6,55,33,15,'1 palmier','palmiers feuillete sucre'],
 // Belgique, Suisse, Luxembourg
 ['Cramique',330,8,52,9.5,50,'1 tranche','pain raisins brioche belge'],['Craquelin',360,8,55,11.5,50,'1 tranche','sucre perle brioche belge'],['Cougnou',340,8,52,10.5,80,'1 part','cougnolle quignon'],
 ['Couque suisse',360,6,48,16,100,'1 couque','couque belge'],['Tarte au riz',230,6,35,7,120,'1 part','riz verviers belge'],['Boulets liégeois',200,14,8,12.5,200,'2 boulets','boulet boulette sauce lapin liege'],
 ['Carbonnade flamande',150,15,7,6.5,300,'1 assiette','carbonade stoofvlees'],['Stoemp',105,2.5,13,4.5,250,'1 portion','puree legumes'],['Filet américain (préparé)',200,17,2,14,100,'1 portion','americain prepare tartare'],
 ['Jambon d’Ardenne',240,27,0.5,15,20,'1 tranche','ardenne jambon cru'],['Cervelas suisse',270,12,1.5,24,100,'1 cervelas','cervelat'],['Tresse au beurre (Zopf)',330,9,47,11,50,'1 tranche','zopf tresse beurre'],
 ['Birchermüesli',110,3,17,3,200,'1 bol','bircher muesli birchermuesli'],['Papet vaudois',120,5,10,7,300,'1 assiette','poireaux saucisse'],
 // Allemagne
 ['Berliner (beignet)',380,6.5,48,18,70,'1 berliner','beignet krapfen'],['Strudel aux pommes',260,3,37,11,120,'1 part','apfelstrudel strudel'],['Stollen',400,6.5,55,17,60,'1 tranche','christstollen'],
 ['Weisswurst',280,11,0.5,26,80,'1 saucisse','saucisse blanche munich'],['Leberkäse',290,12,1,26,100,'1 tranche','leberkase'],['Currywurst',230,10,9,17,200,'1 portion','saucisse curry'],['Pumpernickel',200,5.5,38,1.2,40,'1 tranche','pain seigle noir'],
 // Espagne
 ['Jambon serrano',240,30,0.5,13,20,'1 tranche','jamon serrano espagnol'],['Jambon ibérique',375,30,0.5,28,20,'1 tranche','jamon iberico bellota pata negra'],['Churros',410,5,45,23,60,'3 churros','churro'],
 ['Ensaïmada',420,7,50,21,80,'1 ensaïmada','ensaimada'],['Magdalena',440,5.5,52,23,30,'1 magdalena','madeleine espagnole'],['Tortilla de patatas',150,6,12,9,150,'1 part','omelette espagnole pommes de terre'],
 // Italie
 ['Pandoro',410,7.5,53,19,80,'1 part','pandoro'],['Cantucci',430,10,65,14,10,'1 biscuit','cantuccini biscotti'],['Cannoli',380,7,42,20,80,'1 cannolo','cannolo'],
 ['Piadina',310,8,51,8,100,'1 piadina','piadine'],['Arancini',230,6,30,9.5,120,'1 arancino','arancino'],['Sfogliatella',360,6,45,17,90,'1 sfogliatella','sfogliatelle'],
 // Boucherie
 
 ['Poire, merlan ou araignée de bœuf crus',120,22,0,3.5,150,'1 pièce','poire merlan araignee boeuf boucherie'],
]);

/* Autres noms pour les aliments déjà présents (marques, mots du drive) */
window.ALIMSYN = {
 'Soda sucré': 'coca cola pepsi fanta orangina sprite schweppes', 'Soda light / zéro': 'zero light', 'Pâte à tartiner chocolat noisette': 'nutella',
 'Knacki / saucisse de Strasbourg': 'knack', 'Yaourt protéiné (type HiPro)': 'hipro proteine', 'Fromage frais (type Saint Moret)': 'moret boursin', 'Barre chocolatée (type Mars)': 'mars snickers twix bounty kinder bueno',
 'Pain suédois / Wasa': 'wasa', 'Biscuits secs (type petit beurre)': 'petit beurre', 'Céréales chocolatées': 'chocapic coco pops trésor',
 'Chocolat noir 70 %': 'noir', 'Œuf entier': 'oeufs plein air', 'Lait demi-écrémé': 'lactel candia', 'Jus d’orange': 'tropicana', 'Bâtonnets de surimi': 'surimi',
 'Whey (protéine en poudre)': 'proteine', 'Jambon cru': 'bayonne parme serrano', 'Saucisson sec': 'rosette fuet', 'Bresaola': 'grisons', 'Chorizo': 'doux fort', 'Merguez cuite': 'mouton', 'Steak végétal (soja)': 'vegetal veggie', 'Houmous': 'hummus', 'Café noir': 'cafe', 'Corn flakes': 'petales mais'
};

/* ---------- Trouver l'aliment courant le plus proche d'un nom de produit (photo du drive, recherche)
   Nettoie le nom (marques, poids, abréviations des tickets), tolère les fautes de lecture, et repère le mot principal. ---------- */
window.MATCH = (() => {
 const N = t => String(t || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’`´]/g, ' ').replace(/[^a-z0-9%]+/g, ' ').trim();
 // abréviations fréquentes des commandes drive et des tickets
 const AB = { yt: 'yaourt', yrt: 'yaourt', yaour: 'yaourt', yogourt: 'yaourt', yoghourt: 'yaourt', fro: 'fromage', from: 'fromage', fromag: 'fromage', choc: 'chocolat', chocol: 'chocolat', nat: 'nature',
  pdt: 'pomme terre', pdterre: 'pomme terre', pomm: 'pomme', leg: 'legume', legum: 'legume', jamb: 'jambon', sauc: 'saucisse', sciss: 'saucisse', vol: 'volaille', blc: 'blanc', bl: 'blanc', bf: 'boeuf', bœuf: 'boeuf',
  vbf: 'boeuf', vde: 'viande', vian: 'viande', hach: 'hache', emment: 'emmental', emmen: 'emmental', mozza: 'mozzarella', parmes: 'parmesan', camemb: 'camembert', fra: 'frais', fche: 'fraiche', frche: 'fraiche',
  cr: 'creme', crm: 'creme', ecr: 'ecreme', dem: 'demi', ss: 'sans', av: 'avec', pt: 'petit', pts: 'petit', gd: 'grand', gde: 'grande', ptit: 'petit', boul: 'boulette', poul: 'poulet', pou: 'poulet',
  dind: 'dinde', past: 'pasteurise', confit: 'confiture', conf: 'confiture', biscu: 'biscuit', bisc: 'biscuit', cereal: 'cereale', cer: 'cereale', compt: 'compote', comp: 'compote', jus: 'jus', bte: 'boite',
  surg: 'surgele', surgel: 'surgele', cong: 'surgele', sce: 'sauce', tom: 'tomate', tomat: 'tomate', hcts: 'haricot', har: 'haricot', hv: 'haricot vert', haric: 'haricot', carot: 'carotte',
  oeu: 'oeuf', oeuf: 'oeuf', saum: 'saumon', cab: 'cabillaud', crev: 'crevette', lard: 'lardon', jbon: 'jambon', jbn: 'jambon', saucis: 'saucisson', fil: 'filet', esc: 'escalope', escal: 'escalope',
  lt: 'lait', lait: 'lait', ecreme: 'ecreme', entier: 'entier', crem: 'creme', mayo: 'mayonnaise', vinaig: 'vinaigrette', moutard: 'moutarde', huil: 'huile', oliv: 'olive', tourn: 'tournesol', boiss: 'boisson',
  bruschet: 'bruschetta', brusch: 'bruschetta', skir: 'skyr', skyre: 'skyr', patisse: 'patisserie', vienn: 'viennoiserie', crois: 'croissant', bag: 'baguette', bagu: 'baguette', tranch: 'tranche', tr: 'tranche' };
 // marques et mots du drive qui ne disent rien du produit (enlevés seulement pour trouver l'aliment courant)
 const BR = ['marque repere', 'reflets de france', 'nos regions ont du talent', 'eco plus', 'bonne maman', 'fleury michon', 'pere dodu', 'maitre coq', 'le gaulois', 'petit navire', 'paysan breton', 'la laitiere', 'saint michel', 'st michel', 'label rouge', 'taureau aile', 'carte noire', 'isla delice', 'systeme u',
  'cote d or', 'elle vire', 'william saurin', 'jean roze', 'justin bridou', 'monique ranou', 'tous les jours', 'top budget', 'bien vu', 'mon marche', 'pierre martinet', 'la belle henriette'];
 const NOISE = new Set(('de du des la le les l d au aux a et en pour sur avec un une par x lot pack offre format familial maxi mini promo prix bas lot de sachet sachets boite boites barquette barquettes pot pots bouteille bouteilles brique briques '
  + 'bocal flacon tube etui paquet paquets piece pieces unite unites kg g gr grs ml cl l litre litres vrac bio origine france francais francaise fr pc ue cat categorie cal calibre env environ '
  + 'carrefour leclerc auchan intermarche casino monoprix lidl aldi netto systeme u super hyper drive simpl repere eco president danone lactel candia yoplait activia nestle panzani barilla lustucru bonduelle daucy cassegrain '
  + 'findus picard mccain sodebo harrys jacquet lu herta isla delice labeyrie guyader saupiquet connetable galbani entremont bridel bridelice lactalis siggis ehrmann malo lesieur puget amora maille heinz knorr maggi '
  + 'liebig buitoni charal bigard socopa cochonou aoste materne andros alsa francine ancel vahine rivoire bjorg gerble alpro sojasun quaker kelloggs milka lindt heudebert lipton tropicana joker oasis '
  + 'boucherie boucher artisanal artisanale artisanaux traditionnel traditionnelle tradition fermier fermiere '
  + 'cristaline evian volvic vittel badoit pouce chabrior paturages ferrero kinder ricore nescafe senseo nespresso lavazza ethiquable').split(' '));
 // états de cuisson : ne comptent pas comme mot du produit, mais « cuit » est écarté quand le produit du drive est cru
 const STATE = new Set('cuit cuite cuits cuites cru crue crus crues egoutte egouttes egouttee seche seches sec grille grillee grilles roti rotie'.split(' '));
 const STOP = new Set('de du des la le les et en au aux avec sans a un une type pour sur ou moyenne'.split(' '));
 const sing = w => w.length > 3 ? w.replace(/(eaux)$/, 'eau').replace(/(aux)$/, 'al').replace(/[sx]$/, '') : w;
 function clean(name) {
  let t = ' ' + N(String(name || '').replace(/1\s*\/\s*2/g, ' demi ')) + ' ';
  t = t.replace(/\b\d+\s*x\s*\d+([.,]\d+)?\s*(g|gr|kg|ml|cl|l)\b/g, ' ').replace(/\b\d+([.,]\d+)?\s*(g|gr|grs|kg|ml|cl|l|litres?|%\s*mg|% mg)\b/g, ' ').replace(/\bx\s*\d+\b|\b\d+\s*x\b/g, ' ');
  BR.forEach(b => { t = t.replace(new RegExp('\\b' + b + '\\b', 'g'), ' '); });
  return t.split(/\s+/).filter(Boolean).map(w => AB[w] || w).join(' ').split(' ').filter(w => w && !/^\d/.test(w) && w !== '%' && !NOISE.has(w));
 }
 const words = t => N(t).split(/\s+/).filter(w => w.length >= 2 && !STOP.has(w) && !/^\d/.test(w) && w !== '%').map(sing);
 const lev1 = (a, b) => { // au plus une faute de lecture (lettre en trop, en moins ou changée)
  if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, e = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
  return e + (a.length - i) + (b.length - j) <= 1;
 };
 const near = (q, c) => q === c || (c.length >= 4 && q.length >= 4 && (q.startsWith(c) || c.startsWith(q)) && Math.min(q.length, c.length) >= Math.max(q.length, c.length) * 0.6) || (q.length >= 5 && c.length >= 5 && lev1(q, c));
 const PREP = new WeakMap();
 function prep(list) {
  let p = PREP.get(list); if (p) return p;
  const syn = window.ALIMSYN || {}, extra = {}; (window.ALIM || []).forEach(a => { if (a[7]) extra[a[0]] = a[7]; });
  p = list.map((f, i) => {
   const main = f.name.replace(/\([^)]*\)/g, ' '), inPar = (f.name.match(/\(([^)]*)\)/g) || []).join(' ');
   const alts = main.split('/').map(s => words(s)).map(ws => ({ core: ws.filter(w => !STATE.has(w)), cuit: ws.some(w => /^cuit/.test(w) || w === 'grille' || w === 'roti') })).filter(a => a.core.length);
   return { f, i, n: N(f.name), alts, syn: words(inPar + ' ' + (syn[f.name] || '') + ' ' + (extra[f.name] || '')) };
  });
  PREP.set(list, p); return p;
 }
 const CACHE = new Map();
 /* Renvoie { f, s } : l'aliment le plus proche et la confiance (0 à 1), ou null */
 function best(name, list) {
  const ck = name + '|' + list.length; if (CACHE.has(ck)) return CACHE.get(ck);
  const q = clean(name).map(sing), qCuit = q.some(w => /^cuit/.test(w) || w === 'grille' || w === 'roti');
  let top = null;
  const qw = q.map((x, k) => k ? 1 : 2), qsum = qw.reduce((x, y) => x + y, 0), lowQ = /\b0 ?%|light|allege|zero|0 ?mg/.test(N(name));
  if (q.length) prep(list).forEach(c => {
   const synAll = q.map((x, k) => c.syn.some(sy => near(x, sy)) ? k : -1).filter(k => k >= 0);
   c.alts.forEach(a => {
    const pos = a.core.map(w => q.findIndex(x => near(x, w))), headHit = pos[0] >= 0, synIdx = synAll;
    if (!headHit && !synIdx.length) return;
    // part du nom de l'aliment retrouvée (un autre nom connu, comme une marque, compte comme le mot principal)
    const wsum = a.core.reduce((s, w, k) => s + (k ? 1 : 2), 0), got = a.core.reduce((s, w, k) => s + (pos[k] >= 0 ? (k ? 1 : 2) : 0), 0);
    const cand = (got + Math.min(wsum - got, synIdx.length * 2)) / wsum;
    // part du nom du produit expliquée (le premier mot compte double : c'est souvent le produit lui-même)
    const ex = new Set([...pos.filter(x => x >= 0), ...synIdx]), qcov = [...ex].reduce((s, k) => s + qw[k], 0) / qsum;
    let s = 0.6 * cand + 0.4 * qcov;
    if (a.cuit && !qCuit) s -= 0.3;
    if (!lowQ && /\b0 ?%|allege|light|zero/.test(c.n)) s -= 0.05;
    const n = ex.size, first = Math.min(...ex, 99), k = [s, -first, n, -c.i];
    if (!top || k[0] > top.k[0] + 1e-9 || (Math.abs(k[0] - top.k[0]) < 1e-9 && (k[1] > top.k[1] || (k[1] === top.k[1] && (k[2] > top.k[2] || (k[2] === top.k[2] && k[3] > top.k[3])))))) top = { f: c.f, s: Math.max(0, Math.min(1, s)), k };
   });
  });
  const r = top && top.s >= 0.5 ? { f: top.f, s: top.s } : null;
  if (CACHE.size > 3000) CACHE.clear(); CACHE.set(ck, r); return r;
 }
 /* Classe une liste pour la recherche (quand aucun nom ne contient exactement les mots tapés) */
 function rank(query, list, n = 8) {
  const q = clean(query).map(sing); if (!q.length) return [];
  return prep(list).map(c => { const ws = [...c.alts.flatMap(a => a.core), ...c.syn]; const hit = q.filter(x => ws.some(w => near(x, w))).length; return { f: c.f, s: hit / q.length, l: c.f.name.length }; })
   .filter(o => o.s >= 0.5).sort((a, b) => b.s - a.s || a.l - b.l).slice(0, n).map(o => o.f);
 }
 /* Nom lisible pour chercher en ligne : abréviations développées, poids enlevés, marque gardée */
 function expand(name) {
  return N(String(name || '').replace(/1\s*\/\s*2/g, ' demi ')).replace(/\b\d+\s*x\s*\d+([.,]\d+)?\s*(g|gr|kg|ml|cl|l)\b/g, ' ').replace(/\b\d+([.,]\d+)?\s*(g|gr|grs|kg|ml|cl|l)\b/g, ' ').replace(/\bx\s*\d+\b/g, ' ')
   .split(/\s+/).filter(Boolean).map(w => AB[w] || w).filter(w => !/^\d+$/.test(w)).join(' ').replace(/\s+/g, ' ').trim();
 }
 /* Faute de frappe : « bannane » → « banane ». Seul un mot qu'aucun nom ne contient tel quel est remplacé, par le mot connu le plus proche
    (même première lettre, 1 faute à partir de 4 lettres, 2 à partir de 7 ; deux lettres inversées = 1 faute). */
 const distance = (a, b) => { let p2, p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) { let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1); c[j] = v; } p2 = p; p = c; }
  return p[b.length]; };
 let VK = '', VOC = null;
 function corrige(query, noms, cle) {
  const mots = N(query).split(' ').filter(Boolean); if (!mots.some(w => w.length >= 4)) return '';
  if (!VOC || VK !== cle) { VOC = new Map(); VK = cle; for (const n of noms()) for (const w of N(n).split(' ')) if (w.length > 2) VOC.set(w, (VOC.get(w) || 0) + 1); }
  const tout = [...VOC.keys()].join(' '); let change = false;
  const out = mots.map(w => { if (w.length < 4 || /\d/.test(w) || tout.includes(w.replace(/[sx]$/, ''))) return w;
   const max = w.length >= 7 ? 2 : 1; let top = null;
   for (const [v, n] of VOC) { if (v[0] !== w[0] || Math.abs(v.length - w.length) > max) continue; const d = distance(w, v); if (d <= max && (!top || d < top.d || (d === top.d && n > top.n))) top = { v, d, n }; }
   if (top) change = true; return top ? top.v : w; });
  return change ? out.join(' ') : '';
 }
 return { best, rank, clean, expand, corrige, norm: N };
})();

/* ---------- Boissons alcoolisées et cocktails (pour 100 ml) ----------
   [nom, alcool g, glucides, protéines, lipides, [[contenant, ml], …] (le 1er = par défaut), mots de recherche]
   Alcool en g = degré × 0,789 (densité de l'éthanol). Calories = 7 × alcool + 4 × glucides + 4 × protéines + 9 × lipides
   (règle européenne d'étiquetage, règlement INCO 1169/2011). Bières, vins, champagne, spiritueux : ANSES Ciqual et USDA,
   recoupés avec les étiquettes. Cocktails : recettes de bar classiques (dose de 4 à 5 cl d'alcool fort). */
window.BOISSONS = [
 // Bières
 ['Bière blonde (5 %)',3.9,3.2,0.4,0,[['demi',250],['pinte',500],['canette',330],['bouteille',250]],'pression biere blonde lager pils kronenbourg 1664 heineken stella carlsberg demi pinte'],
 ['Bière blonde légère (4 %)',3.2,3,0.3,0,[['demi',250],['pinte',500],['canette',330]],'pression kronenbourg 33 export light'],
 ['Bière blanche (5 %)',3.9,4,0.5,0,[['demi',250],['pinte',500],['bouteille',330]],'hoegaarden 1664 blanc blanche de bruxelles wheat weizen'],
 ['Bière d’abbaye ambrée (6,5 %)',5.1,4.5,0.5,0,[['demi',250],['pinte',500],['bouteille',330]],'leffe grimbergen affligem pelforth ambree brune speciale'],
 ['Bière forte, triple (8,5 %)',6.7,5,0.6,0,[['verre',330],['demi',250],['pinte',500]],'triple karmeliet chouffe duvel delirium chimay kwak forte'],
 ['Bière IPA (6 %)',4.7,4,0.5,0,[['demi',250],['pinte',500],['canette',330]],'ipa india pale ale craft artisanale'],
 ['Bière sans alcool',0.3,5,0.3,0,[['canette',330],['demi',250],['bouteille',250]],'0.0 zero sans alcool heineken'],
 ['Panaché',1.6,6,0.2,0,[['demi',250],['pinte',500]],'panache biere limonade'],
 ['Monaco (bière, limonade, grenadine)',1.6,8,0.2,0,[['demi',250],['pinte',500]],'monaco grenadine'],
 ['Cidre brut',3.6,3.5,0,0,[['bolée',250],['bouteille',750]],'cidre brut bolee'],
 ['Cidre doux',2,6,0,0,[['bolée',250],['bouteille',750]],'cidre doux bolee'],
 // Vins et champagne
 ['Vin rouge (12,5 %)',9.9,2.6,0.1,0,[['verre',125],['bouteille',750],['pichet',500]],'vin rouge bordeaux cotes du rhone merlot pinot ballon'],
 ['Vin blanc sec (12 %)',9.5,2.6,0.1,0,[['verre',125],['bouteille',750],['pichet',500]],'vin blanc chardonnay sauvignon muscadet riesling'],
 ['Vin rosé (12 %)',9.5,3,0.1,0,[['verre',125],['bouteille',750],['pichet',500]],'vin rose provence'],
 ['Vin blanc moelleux (13 %)',10.3,10,0.1,0,[['verre',100],['bouteille',750]],'moelleux liquoreux sauternes monbazillac jurancon'],
 ['Champagne brut',9.9,2.8,0.3,0,[['flûte',120],['bouteille',750]],'champagne brut flute coupe'],
 ['Crémant, prosecco',8.7,1.5,0.2,0,[['flûte',120],['bouteille',750]],'cremant prosecco mousseux cava petillant'],
 ['Kir (vin blanc et cassis)',9.8,7.7,0.1,0,[['verre',125]],'kir cassis'],
 ['Kir royal',10.2,7.9,0.3,0,[['flûte',125]],'kir royal champagne cassis'],
 ['Porto',15,12,0.1,0,[['verre',60]],'porto muscat vin doux naturel'],
 ['Martini, vermouth',11.8,14,0,0,[['verre',60]],'martini bianco rosso vermouth'],
 ['Sangria',6.3,10,0.1,0,[['verre',150],['pichet',1000]],'sangria'],
 ['Vin chaud',7.9,10,0.1,0,[['tasse',200]],'vin chaud marche de noel'],
 // Alcools forts (40 %)
 ['Whisky',31.6,0,0,0,[['dose',40],['shot',30],['double',80]],'whisky whiskey bourbon scotch jack daniels jameson'],
 ['Vodka',31.6,0,0,0,[['dose',40],['shot',30],['double',80]],'vodka shot'],
 ['Rhum blanc',31.6,0,0,0,[['dose',40],['shot',30]],'rhum rum blanc'],
 ['Rhum ambré',31.6,0,0,0,[['dose',40],['shot',30]],'rhum rum ambre vieux'],
 ['Rhum arrangé',26.6,10,0,0,[['dose',40],['shot',30]],'rhum arrange'],
 ['Gin',31.6,0,0,0,[['dose',40],['shot',30]],'gin'],
 ['Tequila',31.6,0,0,0,[['shot',30],['dose',40]],'tequila mezcal shot'],
 ['Cognac, armagnac',31.6,0,0,0,[['dose',40]],'cognac armagnac brandy digestif'],
 ['Calvados',31.6,0,0,0,[['dose',40]],'calvados trou normand eau de vie'],
 ['Pastis (servi avec eau)',35.5,2,0,0,[['dose',20],['double',40]],'pastis ricard 51 jaune anis'],
 ['Limoncello',23.7,25,0,0,[['verre',40]],'limoncello digestif'],
 ['Liqueur à la crème (type Baileys)',13.4,20,3,14,[['verre',40]],'baileys creme liqueur'],
 // Cocktails et mélanges
 ['Whisky-coca',6.3,8.5,0,0,[['verre',200]],'whisky coca jack coca cola'],
 ['Whisky-coca zéro',6.3,0,0,0,[['verre',200]],'whisky coca zero light'],
 ['Rhum-coca (Cuba libre)',6.3,8.5,0,0,[['verre',200]],'rhum coca cuba libre'],
 ['Vodka-orange',6.3,8,0.6,0.1,[['verre',200]],'vodka orange screwdriver'],
 ['Vodka Red Bull',6.3,8.8,0,0,[['verre',200]],'vodka red bull energy'],
 ['Gin tonic',6.3,7,0,0,[['verre',200]],'gin tonic'],
 ['Mojito',7.9,7.7,0.1,0,[['cocktail',200]],'mojito rhum menthe'],
 ['Spritz',7.2,5.8,0.1,0,[['verre',180]],'spritz aperol'],
 ['Piña colada',8.3,12.9,0.4,2.8,[['cocktail',190]],'pina colada coco ananas'],
 ['Punch planteur',7.4,11.6,0.3,0.1,[['verre',170]],'punch planteur rhum'],
 ['Ti’ punch',30.3,10.6,0,0,[['verre',65]],'ti punch rhum agricole'],
 ['Margarita',26,7.3,0.1,0,[['cocktail',85]],'margarita tequila'],
 ['Caïpirinha',18.6,13.4,0.1,0,[['cocktail',85]],'caipirinha caipi cachaca'],
 ['Sex on the beach',11.3,10.6,0.2,0,[['cocktail',140]],'sex on the beach'],
 ['Cosmopolitan',17.4,8.5,0.1,0,[['cocktail',100]],'cosmopolitan cosmo'],
 ['Moscow mule',8.1,6.6,0,0,[['cocktail',175]],'moscow mule ginger beer'],
 ['Mojito sans alcool',0,9.1,0.1,0,[['cocktail',170]],'virgin mojito sans alcool mocktail'],
 // Sodas et jus (Ciqual)
 ['Cola',0,10,0,0,[['canette',330],['verre',200],['bouteille',500]],'coca cola pepsi soda'],
 ['Cola zéro',0,0.2,0,0,[['canette',330],['verre',200],['bouteille',500]],'coca zero light pepsi max soda'],
 ['Soda aux fruits',0,11.3,0,0,[['canette',330],['verre',200],['bouteille',500]],'fanta orangina oasis soda'],
 ['Limonade',0,8.2,0,0,[['canette',330],['verre',200],['bouteille',500]],'limonade sprite soda'],
 ['Thé glacé',0,5.8,0,0,[['canette',330],['verre',200],['bouteille',500]],'ice tea lipton fuze the glace'],
 ['Boisson énergisante',0,10.2,0.1,0,[['canette',250],['grande canette',500]],'red bull monster energy'],
 ['Jus d’orange (pur jus)',0,9.6,0.6,0,[['verre',200],['grand verre',330]],'jus orange'],
 ['Jus de pomme (pur jus)',0,11.4,0.2,0,[['verre',200],['grand verre',330]],'jus pomme'],
 ['Sirop à l’eau',0,7.7,0.1,0,[['verre',200],['grand verre',330]],'sirop grenadine menthe'],
];

/* ---------- Fast food (valeurs officielles par produit, publiées par chaque enseigne en France) ----------
   [nom, enseigne, unité, poids g, kcal, protéines, glucides, lipides, mots de recherche, pièces par défaut]
   McDonald's : brochure nutritionnelle France (édition 2025-2026, sinon 2014 pour les produits absents).
   Burger King, KFC, Quick : tableaux « par portion » de burgerking.fr, kfc.fr, quick.fr (oct. 2026) ;
   leur poids n'est pas publié : il est estimé, les calories et macros par produit restent exactes.
   O'Tacos : analyse en laboratoire de la CLCV (tacos L), mêmes valeurs pour 100 g en M et XL.
   Subway : tableau Europe 2026 (sub 15 cm, recette standard). Kebab : ANSES Ciqual.
   Domino's : pas de tableau France publié, valeurs moyennes du guide Domino's (part de pizza moyenne). */
window.FASTFOOD = [
 ['Big Mac',"McDonald's",'burger',232,530,27,42,27,'bigmac mcdo macdo'],
 ['McChicken',"McDonald's",'burger',188,434,19,45,19,'mc chicken mcdo'],
 ['Cheeseburger McDo',"McDonald's",'burger',119,300,16,30,13,'cheese mcdo'],
 ['Hamburger McDo',"McDonald's",'burger',105,253,13,29,8.9,'hamburger mcdo'],
 ['Double Cheeseburger',"McDonald's",'burger',173,450,27,31,24,'double cheese mcdo'],
 ['Royal Cheese',"McDonald's",'burger',207,530,32,36,28,'royal cheese mcdo'],
 ['Royal Deluxe',"McDonald's",'burger',227,545,31,32,32,'royal deluxe mcdo'],
 ['Royal Bacon',"McDonald's",'burger',197,505,33,34,26,'royal bacon mcdo'],
 ['CBO',"McDonald's",'burger',247,620,26,55,32,'cbo chicken bacon oignon cassecroute mcdo'],
 ['Filet-O-Fish',"McDonald's",'burger',136,329,15,36,14,'filet o fish poisson mcdo'],
 ['McFish',"McDonald's",'burger',121,284,13,39,7.5,'mc fish poisson mcdo'],
 ['Croque McDo',"McDonald's",'croque',95,260,14,27,10,'croque mcdo'],
 ['Egg McMuffin bacon',"McDonald's",'muffin',130,310,17,27,14,'mcmuffin petit dejeuner mcdo'],
 ['Chicken McNuggets',"McDonald's",'nugget',17.75,43.5,2.5,3.25,2.25,'nuggets mcnuggets mcdo',6],
 ['Frites McDo petite',"McDonald's",'portion',80,240,3,29,12,'frites mcdo petite'],
 ['Frites McDo moyenne',"McDonald's",'portion',114,328,3.9,41,16,'frites mcdo moyenne'],
 ['Frites McDo grande',"McDonald's",'portion',150,445,5,54,22,'frites mcdo grande'],
 ['Deluxe Potatoes moyenne',"McDonald's",'portion',110,215,3,27,10,'potatoes mcdo'],
 ['McFlurry Oreo',"McDonald's",'pot',159,250,6,41,7,'mcflurry glace mcdo'],
 ['Sundae caramel',"McDonald's",'pot',159,325,7,54,9,'sundae glace mcdo'],
 ['Whopper','Burger King','burger',270,629,28,49,35,'whopper bk burger king'],
 ['Double Whopper Cheese','Burger King','burger',400,934,52,49,58,'double whopper cheese bk'],
 ['Veggie Whopper','Burger King','burger',270,595,27,57,29,'veggie whopper vegetarien bk'],
 ['Steakhouse','Burger King','burger',300,829,37,54,51,'steakhouse bk'],
 ['Big King','Burger King','burger',200,482,27,30,28,'big king bk'],
 ['Cheeseburger Burger King','Burger King','burger',125,305,16,29,13,'cheeseburger bk'],
 ['Chicken Louisiane Steakhouse','Burger King','burger',330,846,38,68,46,'chicken louisiane bk'],
 ['King Nuggets','Burger King','nugget',17.5,43.5,2.5,4.25,1.8,'nuggets bk',4],
 ['Chili Cheese','Burger King','bouchée',20,59,1.8,5.2,3.5,'chili cheese bk',6],
 ['Frites Burger King moyennes','Burger King','portion',115,309,3.8,46,13,'frites bk moyenne'],
 ['Onion Rings','Burger King','portion de 6',90,251,4.3,35,11,'onion rings oignon bk'],
 ['Tower Cheese & Bacon','KFC','burger',280,706,29.5,78.5,29.3,'tower kfc'],
 ['Colonel Original','KFC','burger',250,607,29.5,56.4,30,'colonel burger kfc'],
 ['Boxmaster Original','KFC','wrap',280,686,30.1,59.2,35.7,'boxmaster kfc wrap'],
 ['iTwist','KFC','wrap',130,276,12.3,28.6,12.9,'itwist twister wrap kfc'],
 ['Tenders KFC','KFC','tender',50,146,10.1,7,8.5,'tenders poulet kfc bucket',2],
 ['Hot Wings','KFC','aile',40,162,7.6,5.8,12.1,'hot wings ailes kfc bucket',3],
 ['Frites KFC moyennes','KFC','portion',100,226,4,33.7,9.2,'frites kfc moyenne'],
 ['Frites KFC grandes','KFC','portion',140,316,5.6,47.2,12.9,'frites kfc grande'],
 ['Giant','Quick','burger',230,545,27,27,36,'giant quick'],
 ['Giant Max','Quick','burger',260,657,28,38,43,'giant max quick'],
 ['Long Bacon','Quick','burger',220,574,33,39,32,'long bacon quick'],
 ['Long Chicken','Quick','burger',210,528,22,50,26,'long chicken quick'],
 ['Quick’n Toast','Quick','burger',250,619,33,48,33,'quick n toast quick'],
 ['Suprême ClassiQ','Quick','burger',330,758,31,71,38,'supreme quick'],
 ['Cheeseburger Quick','Quick','burger',115,279,15,28,11,'cheeseburger quick'],
 ['Chicken Dips','Quick','pièce',19,44.5,2.75,3.75,2,'chicken dips quick nuggets',4],
 ['Frites Quick moyennes','Quick','portion',115,296,4,39,13,'frites quick moyenne'],
 ['Tacos M',"O'Tacos",'tacos',442,1180,37.6,103.4,66.7,'otacos o tacos tacos m french tacos'],
 ['Tacos L',"O'Tacos",'tacos',454,1212,38.6,106.2,68.5,'otacos o tacos tacos l french tacos'],
 ['Tacos XL',"O'Tacos",'tacos',784,2093,66.6,183.4,118.3,'otacos o tacos tacos xl french tacos'],
 ['Sub poulet teriyaki 15 cm','Subway','sandwich',227,270,22,38,3.3,'subway teriyaki sub'],
 ['Sub Italian B.M.T. 15 cm','Subway','sandwich',217,369,21,36,16,'subway bmt italien sub'],
 ['Sub poulet fajita 15 cm','Subway','sandwich',209,250,21,36,2.6,'subway fajita sub'],
 ['Sub poulet tandoori 15 cm','Subway','sandwich',199,388,26,39,14,'subway tandoori tikka sub'],
 ['Sub thon 15 cm','Subway','sandwich',227,334,20,37,12,'subway thon tuna sub'],
 ['Sub Philly bœuf fromage 15 cm','Subway','sandwich',221,304,20,39,7.2,'subway steak cheese philly sub'],
 ['Sub Veggie Delite 15 cm','Subway','sandwich',165,231,11,35,5.5,'subway vegetarien sub'],
 ['Cookie Subway','Subway','cookie',45,214,2.3,28,10,'cookie subway'],
 ['Pizza Margherita (part)',"Domino's",'part',85,200,8,24,7.5,'dominos pizza fromage margherita'],
 ['Pizza pepperoni (part)',"Domino's",'part',110,275,12,35,10,'dominos pizza pepperoni'],
 ['Pizza Chicken BBQ (part)',"Domino's",'part',115,240,12,31,8,'dominos pizza poulet barbecue'],
 ['Kebab pain (sandwich grec)','Kebab','sandwich',350,914,43.8,97.3,37.1,'kebab grec doner sandwich pain'],
 ['Kebab galette ou pita','Kebab','sandwich',300,699,51.6,46.5,32.4,'kebab grec doner galette durum pita wrap'],
 ['Hamburger Five Guys','Five Guys','burger',300,628,42,38,35.5,'five guys 5 guys burger'],
 ['Cheeseburger Five Guys','Five Guys','burger',325,768,49.4,39.2,46.9,'five guys 5 guys cheese burger'],
 ['Bacon Burger Five Guys','Five Guys','burger',315,706,48.4,38.7,41,'five guys 5 guys bacon'],
 ['Bacon Cheeseburger Five Guys','Five Guys','burger',340,846,55.8,39.9,52.4,'five guys 5 guys bacon cheese'],
 ['Little Hamburger Five Guys','Five Guys','burger',200,433,24,38,21.5,'five guys 5 guys little petit burger'],
 ['Little Cheeseburger Five Guys','Five Guys','burger',215,503,27.7,38.6,27.2,'five guys 5 guys little petit cheese'],
 ['Little Bacon Cheeseburger Five Guys','Five Guys','burger',230,581,34.1,39.3,32.7,'five guys 5 guys little petit bacon cheese'],
 ['Hot Dog Five Guys','Five Guys','hot dog',170,407,16.3,36.1,21.7,'five guys 5 guys hotdog'],
 ['Cheese Dog Five Guys','Five Guys','hot dog',185,477,20,36.7,27.4,'five guys 5 guys hotdog fromage'],
 ['Frites Five Guys Mini','Five Guys','barquette',115,350,5,37,21,'five guys 5 guys frites fries'],
 ['Frites Five Guys Petite','Five Guys','barquette',215,659,10,70,39,'five guys 5 guys frites fries'],
 ['Frites Five Guys Moyenne','Five Guys','barquette',350,1073,16,115,63,'five guys 5 guys frites fries'],
 ['Frites Five Guys Grande','Five Guys','barquette',490,1509,23,162,89,'five guys 5 guys frites fries'],
 ['Milkshake Five Guys (base)','Five Guys','verre',400,625,7.8,75,33,'five guys 5 guys milk shake'],
 ['Little Milkshake Five Guys (base)','Five Guys','verre',200,313,3.9,37,17,'five guys 5 guys milk shake petit'],
 ['Kebab baguette','Sans enseigne','sandwich',300,816,45,89.7,29.4,'kebab sandwich grec'],
 ['Hot-dog','Sans enseigne','hot dog',150,417,16.4,39.5,20.7,'hotdog'],
 ['Croque-monsieur','Sans enseigne','croque',200,506,21.2,52.2,22.8,'croque monsieur'],
 ['Panini trois fromages','Sans enseigne','panini',200,588,34,50,28,'panini fromage'],
 ['Panini jambon cru mozzarella','Sans enseigne','panini',200,474,28.4,51.4,16.6,'panini jambon'],
 ['Pizza jambon fromage','Sans enseigne','part',150,342,16.1,39.3,12.8,'pizza'],
 ['Pizza reine','Sans enseigne','part',150,312,14.3,38.9,10.4,'pizza regina royale champignons'],
 ['Quiche lorraine','Sans enseigne','part',130,350,10.9,28,21.3,'quiche boulangerie'],
 ['Friand à la viande','Sans enseigne','friand',100,354,9.6,27.3,22.6,'friand feuillete boulangerie'],
 ['Friand au fromage','Sans enseigne','friand',100,302,8.2,28.1,17.1,'friand feuillete boulangerie'],
 ['Galette complète (œuf, jambon, fromage)','Sans enseigne','galette',230,504,35.2,35,22.5,'crepe galette bretonne'],
 ['Sushis et makis','Sans enseigne','plateau',200,342,13.4,53.8,7.4,'sushi maki japonais'],
 ['Nuggets de poulet','Sans enseigne','portion',120,300,18.7,23.3,13.9,'nuggets'],
 ['Frites','Sans enseigne','portion',150,387,5,49.1,17.9,'frite'],
];

/* ---------- Apéro de marque (pour 100 g, valeurs des paquets vendus en France, relevées sur Open Food Facts en déc. 2026) ----------
   [nom, marque, kcal, protéines, glucides, lipides, mots de recherche] ; portion = 1 poignée de 30 g */
/* Extras à partager et sucreries (ANSES Ciqual 2025), pour 100 g : [identifiant, nom, famille, kcal, P, G, L, portion g, libellé, mots] */
window.EXTRAS = [
 ['ex25621','Houmous','apero',258,8.1,9,19.9,50,'2 cuillères','hoummous'],
 ['ex25620','Guacamole','apero',191,1.8,4.6,17.2,50,'2 cuillères','avocat'],
 ['ex19863','Tzatziki','apero',138,6.2,3.8,10.9,50,'2 cuillères','sauce yaourt concombre'],
 ['ex11043','Tapenade','apero',229,1.9,3.3,21.9,20,'1 cuillère','olive'],
 ['ex8290','Tarama','apero',501,7.7,4.7,50,30,'1 cuillère','saumon'],
 ['ex26046','Surimi (bâtonnets)','apero',117,7.5,11.8,4.3,50,'3 bâtonnets','surimi'],
 ['ex25108','Samoussa','apero',230,9.3,16.5,13.7,30,'1 pièce','samosa brick'],
 ['ex9230','Pop-corn salé','apero',477,8.3,50.2,24.6,30,'1 bol','popcorn mais'],
 ['ex9232','Pop-corn au caramel','dss',421,6.5,73.2,9.8,50,'1 portion','popcorn cinema'],
 ['ex39515','Glace en bac','dss',191,2.5,26.1,8.4,100,'2 boules','creme glacee boule'],
 ['ex39509','Cône glacé','dss',290,3.5,36.8,13.5,80,'1 cône','glace cornet'],
 ['ex39503','Bâtonnet glacé au chocolat','dss',329,3.3,33.3,20,70,'1 bâtonnet','glace magnum esquimau'],
 ['ex39524','Sorbet','dss',122,0.4,28.7,0.6,100,'2 boules','glace fruit'],
 ['ex23477','Éclair','dss',264,5.8,31.6,11.8,80,'1 éclair','patisserie boulangerie'],
 ['ex23525','Flan pâtissier','dss',211,4,33.2,6.8,130,'1 part','boulangerie'],
 ['ex23479','Tarte aux fruits','dss',205,2.9,30,7.7,120,'1 part','tarte patisserie'],
 ['ex23586','Fondant au chocolat','dss',467,6,43,29.7,80,'1 part','gateau mi cuit moelleux'],
 ['ex23032','Brownie','dss',458,5.9,50.6,25.4,50,'1 brownie','chocolat'],
 ['ex24684','Cookie au chocolat','dss',493,6.4,61,23.8,40,'1 gros cookie','biscuit'],
 ['ex23952','Muffin au chocolat','dss',444,5.6,52.5,23,75,'1 muffin','muffin'],
 ['ex23885','Donut au chocolat','dss',407,5.3,48,21,70,'1 donut','beignet doughnut'],
 ['ex23880','Beignet au sucre','dss',404,7.2,39.4,23.7,70,'1 beignet','donut'],
 ['ex23821','Crêpe au chocolat','dss',388,7.8,54.3,15.1,80,'1 crêpe','nutella pate a tartiner'],
 ['ex24311','Gaufre fourrée au chocolat','dss',534,6.6,56.6,30.5,50,'1 gaufre','gaufrette'],
 ['ex7619','Croissant','dss',420,6.6,45.7,22.6,60,'1 croissant','viennoiserie'],
 ['ex7730','Pain au chocolat','dss',423,7.5,45.4,22.5,65,'1 pain au chocolat','chocolatine viennoiserie'],
 ['ex19698','Tiramisu','dss',242,4.2,30.2,9.8,100,'1 pot','dessert'],
 ['ex39210','Mousse au chocolat','dss',319,7.4,23.8,21.1,80,'1 pot','dessert'],
 ['ex39213','Crème brûlée','dss',269,4.4,17.5,20.1,100,'1 pot','dessert'],
 ['ex31000','Barre chocolatée','dss',492,5.6,61.4,24.1,50,'1 barre','mars snickers twix kitkat'],
 ['ex31060','Bonbons gélifiés','dss',339,4.9,76.9,0.5,30,'1 poignée','bonbon haribo']
];
window.APERO = [
 ['Chips nature craquantes',"Bret's",540,6.1,50,34,'brets bret s chips nature'],
 ['Chips ondulées poulet braisé',"Bret's",542,6.4,50,34,'brets bret s chips poulet braise'],
 ['Chips nature',"Lay's",551,6.3,53,34,'lays lay s chips nature'],
 ['Chips nature La Classique','Vico',517,5.7,45,34,'vico chips nature classique'],
 ['Pringles Original','Pringles',516,5.9,53,30,'pringles tuiles original'],
 ['Curly cacahuète','Vico',488,12.7,52.4,24.2,'curly vico cacahuete souffle'],
 ['Monster Munch','Vico',482,4.4,65.7,22.4,'monster munch vico souffle'],
 ['Doritos nacho cheese','Doritos',513,7.1,59,27,'doritos tortillas nachos fromage'],
 ['Twinuts (cacahuètes enrobées)','Bénénuts',543,14,43,34,'twinuts benenuts cacahuetes enrobees'],
 ['Cacahuètes grillées salées','Bénénuts',615,27,7.2,51,'benenuts cacahuetes grillees salees'],
];

/* ---------- Repas dehors (2026-12-16) : une assiette moyenne de restaurant, cantine ou repas chez des amis, sans marque.
   Valeurs calculées avec la table Ciqual 2025 de l'Anses (plat × poids d'une assiette normale). Petit = 70 %, Normal = 100 %, Gros = 135 %.
   [clé, nom, icône, ce que compte l'assiette normale, kcal, protéines, glucides, lipides] ---------- */
window.DEHORS = [
 ['pizza','Pizza','pizza','1 pizza individuelle (environ 420 g)',983,42,115,37],
 ['burger','Burger frites','burger','1 burger de restaurant (250 g) et 150 g de frites',1112,39,105,58],
 ['kebab','Kebab frites','kebab','1 kebab en pain (300 g) et 130 g de frites',1151,49,133,44],
 ['couscous','Couscous','couscous','1 assiette de couscous royal (environ 600 g)',792,46,84,27],
 ['sauce','Plat en sauce','sauce','Blanquette, bourguignon, curry… (300 g) avec 200 g de riz ou de pâtes',631,52,71,13],
 ['pates','Pâtes','pates','1 assiette de pâtes carbonara ou bolognaise (environ 450 g)',623,25,63,29],
 ['sushi','Sushis','sushi','12 pièces, sushis et makis (environ 300 g)',513,20,81,11],
 ['salade','Salade composée','salade','1 grande salade avec poulet, fromage et sauce (350 g)',529,28,17,35],
 ['viande','Viande frites','viande','1 pièce de viande grillée (200 g) et 200 g de frites',976,59,65,52],
 ['galette','Galette','galette','1 galette complète jambon, œuf, fromage (230 g)',504,35,35,23],
 ['sandwich','Sandwich','sandwich','1 sandwich baguette jambon-beurre ou fromage (250 g)',675,28,88,24],
 ['fete','Repas de fête','fete','Entrée, plat en sauce, fromage et dessert',1370,55,110,75],
];
/* Ajouts d'une touche : [clé, nom, kcal, protéines, glucides, lipides] (Ciqual : dessert moyen 120 g, pain 45 g, soda 33 cl) */
window.DEHORS_PLUS = [['dessert','Dessert',306,5,39,14],['pain','Pain',129,4,26,1],['boisson','Boisson sucrée',139,0,35,0]];
