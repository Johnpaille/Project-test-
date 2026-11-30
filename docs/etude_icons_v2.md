# Étude — fidélité de Mythic Brawl aux règles ICONS (2026-11-30)

But : rapprocher le beat'em up du moteur du JDR de la campagne, sans casser le rythme arcade.

> ⚠️ Source des règles : le texte de base d'ICONS (édition Assembled / Open Game Content) n'était pas
> accessible en ligne au moment de l'étude (ogc.rpglibrary.org en erreur 522). Les règles ci-dessous
> viennent de sources secondaires (voir fin) et de la mémoire générale du système.
> **À valider contre le livre que la table utilise ("Icons V2" = Assembled Edition ? autre ?).**

## 1. Le moteur ICONS en bref

| Règle ICONS | Détail |
|---|---|
| 6 caractéristiques | Prouesse, Coordination, Force, Intellect, Vigilance, Volonté — échelle 1 à 10 (4-6 = humain moyen/doué, 7+ = surhumain) |
| Test | effort = niveau + (d6 − d6), comparé à une difficulté |
| Résultats | effort − difficulté : échec si < 0 ; modéré, majeur, **massif à 5+** |
| Combat | attaque CaC = Prouesse vs Prouesse ; à distance = Coordination vs Coordination (esquive) |
| Dégâts | niveau du pouvoir/de la force − armure, retirés de l'Endurance |
| Endurance (Stamina) | Force + Volonté ; à 0 = hors combat |
| Effets bonus | succès majeur/massif : **slam** (projeté), **stun** (assommé), **kill** (si l'attaquant le veut) ; test de Force de la cible contre le niveau de dégâts |
| Pouvoirs | chacun a un niveau 1-10 qui sert d'effort ; extras / limites |
| Power stunts | usage ponctuel inédit d'un pouvoir, payé en Détermination |
| Détermination | ressource : effort déterminé, stunts, récupérer, retcon ; gagnée via les Qualités (troubles) |
| Qualités | phrases qui décrivent le perso (épithète, connexion, trouble…) ; on les "tague" pour dépenser la Détermination |
| Spécialités | +1/+2/+3 (expert/maître) sur un domaine |

## 2. Ce que fait le jeu aujourd'hui

| Jeu actuel | Équivalent ICONS | Écart |
|---|---|---|
| PV 100 pour tous les héros | Endurance = Force + Volonté | Tous les héros identiques |
| Énergie bleue 0-100 (+6 par coup, +0,4/frame en charge) | Détermination | Proche dans l'esprit, mais pas liée aux Qualités |
| Power-up (100 d'énergie, 10 s, +50 % dégâts) | effort déterminé / power stunt | Bon équivalent "massif" |
| Dégâts fixes par attaque (22, 26, 34…) | niveau du pouvoir − armure | Pas d'armure, pas de lien avec un niveau |
| Pas d'aléa | d6 − d6 | Totalement déterministe |
| Knockback, stun (cri de guerre, fumigène) | slam / stun | Présents, mais sans test de Force de la cible |
| Kits par héros (`HERO.sp`) | Pouvoirs de la fiche | Kits fidèles à l'identité, pas aux niveaux |

## 3. Propositions (de la plus rentable à la plus lourde)

### A. Fiches ICONS dans `HEROES` (petit, base de tout)
Ajouter `ab:{pr,co,fo,in,vi,vo}` et `pw:{...}` par héros, recopiés des fiches de la campagne.
Puis dériver :
- **PV max = (Force + Volonté) × 10** (ex. Force 6 + Volonté 5 = 110).
- **Vitesse de marche** ← Coordination (±5 % par point autour de 5).
- **Dégâts CaC** ← Force (ou Prouesse) ; **dégâts à distance** ← niveau du pouvoir correspondant.
  Formule simple : `dmg = niveau × 4` (niveau 6 = 24, proche des valeurs actuelles).
- **Armure** des ennemis : `dmg = max(1, (niveau − armure) × 4)`. Les robots Hazard ont une armure 2-4, les boss 5-7.

Coût : ~30 lignes. Effet : chaque héros a une "fiche" visible et cohérente avec la table.

### B. Paliers de réussite sur chaque coup (moyen, très "ICONS")
À chaque coup : `marge = attaque + d6 − d6 − défense` (Prouesse ou Coordination de la cible).
- marge < 0 : **raté / esquivé** (afficher "ESQUIVE").
- 0-2 : modéré, dégâts normaux.
- 3-4 : **majeur**, ×1,5 + **slam** (knockback) si la Force de la cible < niveau.
- 5+ : **massif**, ×2 + **stun** 1 s ; popup "MASSIF !".

Garder le hasard doux : jamais plus de 2 ratés d'affilée (sinon frustrant en action).
Coût : une fonction `test()` appelée dans `hurtRobot` / `hurtPlayer`.

### C. Détermination à la place de l'énergie bleue (moyen)
- Renommer la jauge en **Détermination**, en points (ex. 5 pips) plutôt qu'en 0-100.
- Coûts : pouvoir spécial (M tap / G) = 1 pt, power-up (effort déterminé) = 3 pts.
- **Gain par les troubles** (règle ICONS) : quand la Qualité-trouble du héros se déclenche
  (ex. Hawkees à 1 PV, Phantom touché, allié capturé), +1 pt avec un message.
- Départ : `6 − nombre de pouvoirs` comme la règle (minimum 1) ; les héros à gros kit démarrent bas.

### D. Qualités affichées et "taguées" (petit, surtout narratif)
- 3 Qualités par héros dans `HEROES` (épithète, connexion, trouble), montrées sur `persos.html`.
- Le trouble donne de la Détermination (voir C). L'épithète débloque le power-up.

### E. Power stunts (lourd, optionnel)
Combo "power-up + direction + M" = usage inédit du pouvoir principal, payé en Détermination.
À ne faire qu'après A-C.

### F. Ennemis notés en ICONS (moyen)
Chaque type de robot / boss reçoit Prouesse, Coordination, Force, Armure, Endurance.
Zeus, Cerbère, etc. : niveaux 8-10, ce qui donne le respect "massif" voulu.

## 4. Ordre conseillé
1. **A** (fiches + PV + dégâts dérivés) — besoin des fiches de la campagne.
2. **B** (paliers de réussite) — c'est ce qui fera "ICONS" à l'écran.
3. **C + D** (Détermination + Qualités) ensemble.
4. **F**, puis **E** si l'envie y est.
Les 3 héros manquants (Necrosis, Aetos, Karnak) seront plus simples à faire après A : leur fiche donne directement leurs stats.

## 5. Questions ouvertes
- Quelle édition exacte = "Icons V2" (Assembled Edition 2014 ? traduction FR ?).
- Fiches ICONS des 9 héros et des boss : à fournir (niveaux de caractéristiques, pouvoirs, Qualités).
- Niveau d'aléa acceptable en jeu d'action (B) : tout, seulement les critiques, ou rien.

## Sources
- [ICONS — 2d4chan](https://2d4chan.org/wiki/ICONS_Superpowered_Roleplaying)
- [Choosing a supers system part 4: ICONS — myherobrain](https://myherobrain.blog/2024/12/18/choosing-a-supers-system-part-4-icons/)
- [ICONS wiki — Success Pyramid](https://icons.miraheze.org/wiki/Success_Pyramid) (massif = effort − difficulté ≥ 5)
- [ICONS wiki — Stamina Variants](https://icons.miraheze.org/wiki/Stamina_Variants) (Endurance = Force + Volonté)
- [ICONS wiki — Determination Variants](https://icons.miraheze.org/wiki/Determination_Variants) (Détermination selon le nombre de pouvoirs)
- [Sean Patrick Fannon's ICONS House Rules](https://icons.miraheze.org/wiki/Sean_Patrick_Fannon%27s_ICONS_House_Rules)
