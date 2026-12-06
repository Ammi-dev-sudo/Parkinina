# Parkinina · Poste de contrôle parking

Application Angular de gestion d'un parking : tableau de bord, plan des places, réservations, abonnements, entrées/sorties, véhicules, tarifs, statistiques et utilisateurs.

## Stack

- Angular 22 (standalone components, signals)
- TypeScript, RxJS
- API REST Spring Boot : [Parkinina-api](https://github.com/Ammi-dev-sudo/Parkinina-api)
- Authentification HTTP Basic

## Développement

```bash
npm install
npm run start
```

L'application tourne sur `http://localhost:4200` et le proxy Angular redirige `/api` vers le backend local sur `http://localhost:8081`.

Comptes de démonstration :

| Rôle | Email | Mot de passe |
| --- | --- | --- |
| Administrateur | `admin@parking.com` | `admin` |
| Manager | `manager@parking.com` | `manager` |
| Opérateur | `operator@parking.com` | `operator` |
| Utilisateur | `user@parking.com` | `user` |

## Production

```bash
npm run build
```

Le build est généré dans `dist/parking-app/browser`. L'URL de l'API est définie dans `src/environments/environment.production.ts`.

Déploiement Vercel : importer ce dépôt, le framework Angular et la configuration `vercel.json` sont détectés automatiquement.

## Structure

- `src/app/pages` : écrans métier (dashboard, places, réservations, abonnements, entrées, véhicules, tarifs, statistiques, utilisateurs, login)
- `src/app/core` : modèles, services API, authentification et guards
- `src/app/shared` : composants réutilisables (modales, pagination, plan de parking, toasts)
- `src/app/layout` : coque et navigation
