# Prompt — Chorégraphie d’animations du parking

## Prompt de référence

Tu interviens sur l’application Angular `parking-app`. L’objectif est de concevoir une véritable chorégraphie d’animations professionnelle, cohérente et utile sur **toutes les pages**, et pas seulement quelques transitions génériques.

### Périmètre

- Pages publiques : `/login`.
- Pages applicatives : `/dashboard`, `/statistics`, `/spaces`, `/reservations`, `/subscriptions`, `/entries`, `/vehicles`, `/tariffs`, `/users`.
- Composants partagés : coque, navigation, tableaux, plan de parking, filtres, pagination, modales, confirmation, toasts et états de chargement/vide/erreur.

### Intentions

- Conserver l’identité visuelle existante, notamment le rouge profond `#981126`, la typographie et la structure des écrans.
- Ne pas modifier le fonctionnement métier ni le backend sans nécessité.
- Ne pas reprendre le design d’une autre application.
- Donner une impression de précision, de maîtrise et de fluidité : mouvements courts, séquencés, lisibles et non décoratifs.
- Animer en priorité ce qui aide à comprendre : arrivée d’une page, hiérarchie des informations, changement de statut, résultat d’une action, ouverture d’une modale, mise à jour d’une ligne ou d’une place.
- Éviter les animations qui se répètent à chaque actualisation de données, qui retardent l’action ou qui attirent l’attention sans raison.

### Chorégraphie attendue

- **Navigation et coque** : transition de route, apparition séquencée de l’en-tête, des actions et des blocs, navigation latérale stable, retour visuel sur l’onglet actif.
- **Tableaux de bord et statistiques** : entrée décalée des KPI, des graphiques, du calendrier et des listes ; mise en valeur des valeurs et des barres ; transitions propres au changement de jour ou de mois.
- **Plan de parking** : révélation des zones et des places, animation du véhicule ou du pictogramme, feedback net sur la sélection et sur le changement de statut.
- **Registres et tableaux** : lignes séquencées, survol discret, flash de mise à jour après une action, états vides et chargements animés.
- **Formulaires et modales** : apparition du panneau, contenu et champs décalés, focus visible, actions de confirmation lisibles.
- **Filtres, pagination et notifications** : apparition des filtres actifs, feedback de pagination, toasts avec durée de vie visible.
- **Connexion** : conserver une entrée élégante du panneau de gauche, du formulaire et des comptes de démonstration, sans réintroduire de faux bloc de plan de masse.

### Contraintes de qualité

- Respecter `prefers-reduced-motion` sur tous les écrans et proposer un rendu statique propre.
- Garder des animations légères sur mobile et limiter l’animation des longues listes.
- Ne pas provoquer de débordement horizontal ni de décalage de mise en page.
- Ne pas bloquer le focus, la saisie ou les actions rapides.
- Vérifier chaque route en desktop et en mobile, puis vérifier explicitement le mode mouvement réduit.
- Lancer le build de production et les tests unitaires après les changements.
- Documenter le prompt et le suivi dans un fichier Markdown versionné.

## Checklist d’application

- [x] En-têtes de page séquencés : eyebrow, titre, description, métadonnées et actions.
- [x] En-têtes de panneaux et barres d’outils animés.
- [x] Filtres actifs, pagination, erreurs, notices et états vides animés.
- [x] Formulaires de modales animés par section et par champ.
- [x] Plan de parking : zones, barres de répartition, véhicules, pictogrammes et statuts.
- [x] Dashboard : hero, actions, cadran d’occupation, KPI et colonnes latérales.
- [x] Statistiques : calendrier, jour sélectionné et graphique hebdomadaire.
- [x] Abonnements : mise en avant des échéances proches.
- [x] Notifications avec barre de durée de vie.
- [x] Mode `prefers-reduced-motion` neutralisant les animations et transformations.
- [x] Limitation du nombre d’animations de lignes, de places et de jours sur mobile.
- [x] Vérification desktop/mobile des routes applicatives.
- [x] Build de production et tests unitaires.
