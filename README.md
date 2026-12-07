# <div align="center">SmartCampus</div>

<div align="center">

**Plateforme moderne de gestion et de réservation des espaces du campus**

[![Java](https://img.shields.io/badge/Java-21-orange.svg)](https://www.oracle.com/java/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.5.0-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![React](https://img.shields.io/badge/React-18-61DAFB.svg)](https://react.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791.svg)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED.svg)](https://www.docker.com/)
[![Kubernetes](https://img.shields.io/badge/Kubernetes-Ready-326CE5.svg)](https://kubernetes.io/)

Projet DevOps — ENSA Khouribga

</div>

---

## À propos

**SmartCampus** est une application full-stack destinée à centraliser la réservation des installations universitaires : salles de cours, laboratoires, amphithéâtres, espaces de conférence et salles collaboratives.

L'application distingue trois profils :

- **Étudiant** : consulter les salles, vérifier la disponibilité et gérer ses réservations.
- **Professeur** : réserver des infrastructures pour les cours, TP et événements pédagogiques.
- **Administrateur** : approuver ou rejeter les demandes, gérer les salles et consulter les utilisateurs.

Le backend suit une architecture MVC et expose une API REST sécurisée. Le frontend React offre une interface responsive avec thèmes clair/sombre et calendrier de disponibilité.

---

## Fonctionnalités

- 🔐 Authentification sécurisée avec JWT
- 👥 Gestion des rôles étudiant, professeur et administrateur
- 🏫 Catalogue des salles avec recherche, filtres et capacité
- 📅 Créneaux disponibles affichés par tranche de 30 minutes
- 🗓️ Vue hebdomadaire des disponibilités
- 🔒 Détection des conflits pour éviter les doubles réservations
- ✅ Workflow de validation des réservations
- ❌ Annulation, modification et consultation de l'historique
- 📊 Tableau de bord adapté au rôle connecté
- 🛠️ Gestion administrative des salles et des utilisateurs
- 📧 Notifications e-mail optionnelles
- 🌙 Thème clair et sombre
- 🐳 Support Docker Compose et Kubernetes
- 🧪 Tests unitaires et tests d'intégration

---

## Architecture MVC

```text
┌─────────────────────────── Navigateur ───────────────────────────┐
│                                                                  │
│  React 18 + Vite                                                │
│  Pages  ──  Composants  ──  AuthContext  ──  Client Axios        │
│                                  │                               │
└──────────────────────────────────┼───────────────────────────────┘
                                   │ API REST / JSON
                                   ▼
┌─────────────────────── Spring Boot 3.5 / Java 21 ────────────────┐
│                                                                  │
│  Controller  ──►  Service  ──►  Repository  ──►  JPA/Hibernate │
│       │                         │                                │
│       │                    Entités                              │
│       ▼                         ▼                                │
│  DTO / validation          PostgreSQL                             │
│                                                                  │
│  Spring Security + filtre JWT + gestion CORS                     │
└──────────────────────────────────────────────────────────────────┘
```

| Couche | Emplacement | Responsabilité |
|:--|:--|:--|
| **Modèle** | `src/main/java/ma/ensa/entity/` | Entités JPA `User`, `Facility` et `Booking` |
| **Accès aux données** | `src/main/java/ma/ensa/repository/` | Repositories Spring Data JPA |
| **Contrôleur** | `src/main/java/ma/ensa/controller/` | Points d'entrée REST et formats HTTP |
| **Service** | `src/main/java/ma/ensa/service/` | Règles métier, réservations et e-mails |
| **Sécurité** | `src/main/java/ma/ensa/security/` | JWT, filtre d'authentification et utilisateurs |
| **DTO** | `src/main/java/ma/ensa/dto/` | Objets d'entrée et de sortie |
| **Vue** | `frontend/src/` | Pages, composants React et contextes |

---

## Structure du projet

```text
smartcampus/
├── src/
│   ├── main/
│   │   ├── java/ma/ensa/
│   │   │   ├── Application.java
│   │   │   ├── config/               # Sécurité et peuplement des données
│   │   │   ├── controller/           # API REST
│   │   │   ├── dto/                  # Requêtes et réponses
│   │   │   ├── entity/               # Entités JPA
│   │   │   ├── repository/           # Accès PostgreSQL
│   │   │   ├── security/             # JWT et détails utilisateur
│   │   │   └── service/              # Logique métier
│   │   └── resources/
│   │       └── application.properties
│   └── test/java/                    # Tests unitaires et d'intégration
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── k8s/
│   ├── configmap.yaml
│   ├── secret.yaml
│   ├── postgres.yaml
│   ├── deployment.yaml
│   └── service.yaml
├── compose.yaml
├── Dockerfile
└── pom.xml
```

---

## Technologies

| Élément | Technologie |
|:--|:--|
| Langage backend | Java 21 |
| Framework backend | Spring Boot 3.5 |
| Sécurité | Spring Security + JJWT 0.12 |
| Persistence | Spring Data JPA / Hibernate |
| Base de données | PostgreSQL |
| Build backend | Maven |
| Tests | JUnit 5, Spring Test |
| Framework frontend | React 18 |
| Routage | React Router 6 |
| Requêtes HTTP | Axios |
| Build frontend | Vite 5 |
| Dates | date-fns |
| Conteneurisation | Docker / Docker Compose |
| Orchestration | Kubernetes |

---

## Démarrage rapide

### Prérequis

- Java 21 ou supérieur
- Maven 3.9 ou supérieur
- PostgreSQL 16 recommandé
- Node.js 18 ou supérieur
- npm
- Docker Desktop / Kubernetes, facultatifs

### 1. Préparer PostgreSQL

```sql
CREATE DATABASE smartcampus;
```

Le modèle est créé ou mis à jour automatiquement grâce à :

```properties
spring.jpa.hibernate.ddl-auto=update
```

### 2. Configurer le backend

Les paramètres principaux peuvent être fournis par des variables d'environnement :

| Variable | Valeur locale par défaut | Description |
|:--|:--|:--|
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://localhost:5432/smartcampus` | URL JDBC |
| `SPRING_DATASOURCE_USERNAME` | `postgres` | Utilisateur PostgreSQL |
| `SPRING_DATASOURCE_PASSWORD` | — | Mot de passe PostgreSQL |
| `JWT_SECRET` | Clé aléatoire en développement | Secret de signature JWT |
| `JWT_EXPIRATION_MS` | `86400000` | Durée de validité du token |
| `ADMIN_SECRET` | Vide | Secret requis pour créer un administrateur |
| `FRONTEND_URL` | `http://localhost:5173` | Origine autorisée par CORS |
| `APP_SEED_ENABLED` | `false` | Active les données de démonstration |
| `MAIL_ENABLED` | `false` | Active les notifications e-mail |
| `MAIL_HOST` | — | Serveur SMTP |
| `MAIL_PORT` | `587` | Port SMTP |
| `MAIL_USERNAME` | — | Utilisateur SMTP |
| `MAIL_PASSWORD` | — | Mot de passe SMTP |
| `MAIL_FROM` | `no-reply@smartcampus.local` | Adresse expéditrice |

Exemple PowerShell :

```powershell
$env:SPRING_DATASOURCE_PASSWORD = "votre_mot_de_passe"
$env:JWT_SECRET = "une-cle-secrete-d-au-moins-32-caracteres"
$env:APP_SEED_ENABLED = "true"
```

### 3. Charger les données de démonstration

Activez le peuplement avec `APP_SEED_ENABLED=true`. Le mécanisme est idempotent : il ne supprime ni ne modifie les données existantes.

Comptes disponibles :

| Rôle | E-mail | Mot de passe |
|:--|:--|:--|
| Administrateur | `admin@usms.ac.ma` | `Admin@2026` |
| Professeur | `k.bennani@usms.ac.ma` | `Faculty@2026` |
| Professeur | `s.elidrissi@usms.ac.ma` | `Faculty@2026` |
| Étudiant | `a.nekhdou@usms.ac.ma` | `Student@2026` |
| Étudiant | `y.amrani@usms.ac.ma` | `Student@2026` |

### 4. Lancer l'application

Depuis un premier terminal :

```bash
mvn spring-boot:run
```

Depuis un second terminal :

```bash
cd frontend
npm install
npm run dev
```

Ouvrez :

- Frontend : http://localhost:5173
- API : http://localhost:8080
- Santé : http://localhost:8080/api/health

---

## Référence de l'API

Toutes les réponses JSON utilisent une sérialisation `snake_case`.

### Authentification

| Méthode | Endpoint | Accès | Description |
|:--|:--|:--|:--|
| `POST` | `/api/auth/register` | Public | Inscrire un utilisateur |
| `POST` | `/api/auth/login` | Public | Connexion et retour du JWT |
| `POST` | `/api/auth/logout` | Public | Déconnexion côté application |
| `GET` | `/api/auth/me` | JWT | Profil de l'utilisateur connecté |
| `PUT` | `/api/auth/profile` | JWT | Modifier le profil |
| `GET` | `/api/auth/users` | Admin | Liste des utilisateurs |

Pour créer un administrateur, utilisez l'en-tête :

```http
x-admin-secret: VOTRE_ADMIN_SECRET
```

### Salles

| Méthode | Endpoint | Accès | Description |
|:--|:--|:--|:--|
| `GET` | `/api/facilities` | Public | Liste des salles |
| `GET` | `/api/facilities/{id}` | Public | Détails d'une salle |
| `POST` | `/api/facilities` | Admin | Ajouter une salle |
| `PUT` | `/api/facilities/{id}` | Admin | Modifier une salle |
| `DELETE` | `/api/facilities/{id}` | Admin | Désactiver une salle |
| `PATCH` | `/api/facilities/{id}/activate` | Admin | Réactiver une salle |

Le filtre `includeInactive=true` permet notamment aux administrateurs de consulter les salles désactivées.

### Réservations

| Méthode | Endpoint | Accès | Description |
|:--|:--|:--|:--|
| `GET` | `/api/bookings` | JWT | Réservations autorisées pour l'utilisateur |
| `GET` | `/api/bookings/{id}` | JWT | Détail d'une réservation |
| `POST` | `/api/bookings` | JWT | Créer une réservation |
| `PUT` | `/api/bookings/{id}` | JWT/Admin | Modifier ou changer le statut |
| `DELETE` | `/api/bookings/{id}` | JWT | Annuler une réservation |

### Disponibilité

| Méthode | Endpoint | Accès | Description |
|:--|:--|:--|:--|
| `GET` | `/api/availability` | Public | Créneaux de 30 minutes |
| `GET` | `/api/availability/week` | Public | Disponibilité hebdomadaire |
| `GET` | `/api/health` | Public | État de santé de l'application |

Exemple :

```http
GET /api/availability?facility_id=1&date=2026-12-08&start_time=08:00&end_time=18:00
Authorization: Bearer <JWT>
```

---

## Règles métier

### Prévention des conflits

Avant toute création ou modification, le backend vérifie les chevauchements de créneaux :

```sql
booking.startTime < endTime
AND booking.endTime > startTime
AND booking.facility = facility
AND booking.status != CANCELLED
```

Une collision retourne une erreur HTTP `409 Conflict`.

### Validation des réservations

- L'heure de début doit précéder l'heure de fin.
- La durée maximale est limitée à 8 heures.
- Les réservations dans le passé sont interdites.
- Le nombre de participants ne peut dépasser la capacité de la salle.
- Les salles désactivées ne peuvent pas être réservées.

### Workflow d'approbation

1. Une salle avec approbation obligatoire crée une réservation `PENDING`.
2. Un administrateur approuve ou rejette la demande.
3. Le statut devient `CONFIRMED` ou `REJECTED`.
4. Une notification e-mail est envoyée si `MAIL_ENABLED=true`.

---

## Docker

Le projet fournit un `Dockerfile` pour lancer le backend sur Java 21.

### Construire le JAR et l'image

```bash
mvn clean package
docker build -t smartcampus:1.0 .
docker run -p 8081:8080 \
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://host.docker.internal:5432/smartcampus \
  -e SPRING_DATASOURCE_USERNAME=postgres \
  -e SPRING_DATASOURCE_PASSWORD=votre_mot_de_passe \
  -e JWT_SECRET=une-cle-secrete-d-au-moins-32-caracteres \
  smartcampus:1.0
```

L'API est ensuite disponible sur http://localhost:8081.

### Docker Compose

```bash
docker volume create smartcampus-data
docker compose up -d --build
docker compose ps
docker compose logs -f api
```

Compose démarre PostgreSQL sur le port interne `5432` et l'API sur http://localhost:8081. Les identifiants PostgreSQL de démonstration sont définis dans `compose.yaml`.

> La volume nommé `smartcampus-data` déclaré dans `compose.yaml` est externe. Créez-le avec la commande ci-dessus avant le premier démarrage.

---

## Kubernetes

Les manifestes disponibles dans `k8s/` déploient l'application, PostgreSQL et un service interne.

### Déploiement

```bash
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/postgres.yaml
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
```

### Vérification

```bash
kubectl get pods
kubectl get services
kubectl rollout status deployment/smartcampus
```

Avant le déploiement, adaptez les valeurs suivantes :

- mot de passe PostgreSQL dans `k8s/secret.yaml`
- URL de base de données dans `k8s/configmap.yaml`
- image dans `k8s/deployment.yaml`
- nombre de replicas selon les besoins

---

## Tests

Lancer tous les tests Maven :

```bash
mvn test
```

Lancer uniquement la vérification frontend :

```bash
cd frontend
npm run lint
npm run build
```

---

## Variables de production

Avant une mise en production :

- remplacer toutes les valeurs de démonstration ;
- définir une clé `JWT_SECRET` longue et aléatoire ;
- définir `ADMIN_SECRET` ;
- restreindre `FRONTEND_URL` aux domaines autorisés ;
- fournir les identifiants PostgreSQL via un Secret ;
- activer HTTPS ;
- sauvegarder régulièrement le volume PostgreSQL ;
- vérifier les sondes de santé avant toute exposition publique.

---

## Équipe

Projet réalisé dans le cadre du module DevOps à l'École Nationale des Sciences Appliquées de Khouribga.

---

<div align="center">

**SmartCampus** — Réservation intelligente des infrastructures universitaires

</div>
