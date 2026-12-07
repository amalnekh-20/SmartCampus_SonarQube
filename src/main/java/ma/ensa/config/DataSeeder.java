package ma.ensa.config;

import ma.ensa.entity.Booking;
import ma.ensa.entity.Facility;
import ma.ensa.entity.User;
import ma.ensa.repository.BookingRepository;
import ma.ensa.repository.FacilityRepository;
import ma.ensa.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Données de démonstration SmartCampus (comptes, salles, réservations).
 *
 * <p>Désactivé par défaut : activer avec {@code APP_SEED_ENABLED=true}
 * (propriété {@code app.seed.enabled}). Le peuplement est idempotent et non destructif :
 * <ul>
 *   <li>un compte n'est créé que si son e-mail n'existe pas encore ;</li>
 *   <li>une salle n'est créée que si aucune salle ne porte déjà ce nom ;</li>
 *   <li>les réservations de démonstration ne sont créées que pour les salles insérées
 *       pendant cette exécution (donc une seule fois, sans conflit de créneau).</li>
 * </ul>
 * Aucune donnée existante n'est modifiée ni supprimée.</p>
 */
@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    static final String ADMIN_EMAIL = "admin@usms.ac.ma";

    private final UserRepository userRepository;
    private final FacilityRepository facilityRepository;
    private final BookingRepository bookingRepository;
    private final PasswordEncoder passwordEncoder;
    private final TransactionTemplate transactionTemplate;

    public DataSeeder(UserRepository userRepository,
                      FacilityRepository facilityRepository,
                      BookingRepository bookingRepository,
                      PasswordEncoder passwordEncoder,
                      PlatformTransactionManager transactionManager) {
        this.userRepository = userRepository;
        this.facilityRepository = facilityRepository;
        this.bookingRepository = bookingRepository;
        this.passwordEncoder = passwordEncoder;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @Override
    public void run(String... args) {
        SeedResult result = seed();
        log.info("DataSeeder : {} compte(s), {} salle(s) et {} réservation(s) de démonstration ajoutés.",
                result.users(), result.facilities(), result.bookings());
    }

    /** Résultat d'une exécution : nombre d'éléments réellement insérés. */
    public record SeedResult(int users, int facilities, int bookings) { }

    /** Exécute le peuplement dans une transaction ; ne fait rien si tout existe déjà. */
    public SeedResult seed() {
        return transactionTemplate.execute(status -> {
            Map<String, User> users = new HashMap<>();
            int createdUsers = 0;
            for (DemoUser demo : DEMO_USERS) {
                User existing = userRepository.findByEmail(demo.email()).orElse(null);
                if (existing != null) {
                    users.put(demo.email(), existing);
                } else {
                    // Le hachage BCrypt n'est calculé que pour les comptes réellement créés.
                    users.put(demo.email(), userRepository.save(toUser(demo)));
                    createdUsers++;
                }
            }

            Set<String> existingNames = facilityRepository.findAll().stream()
                    .map(f -> normalize(f.getName()))
                    .collect(Collectors.toSet());
            Map<String, Facility> createdFacilities = new HashMap<>();
            for (Facility demo : demoFacilities()) {
                if (!existingNames.contains(normalize(demo.getName()))) {
                    createdFacilities.put(demo.getName(), facilityRepository.save(demo));
                }
            }

            List<Booking> bookings = demoBookings(users, createdFacilities);
            bookingRepository.saveAll(bookings);

            return new SeedResult(createdUsers, createdFacilities.size(), bookings.size());
        });
    }

    private static String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }

    // ── Comptes ─────────────────────────────────────────────────────────────

    private record DemoUser(String name, String email, String rawPassword, User.Role role,
                            String studentId, String department) { }

    private static final List<DemoUser> DEMO_USERS = List.of(
            new DemoUser("Admin SmartCampus", ADMIN_EMAIL, "Admin@2026", User.Role.ADMIN,
                    "ADM-001", "Administration Générale"),
            new DemoUser("Dr. Karim Bennani", "k.bennani@usms.ac.ma", "Faculty@2026", User.Role.FACULTY,
                    "ENS-104", "Génie Informatique"),
            new DemoUser("Prof. Salma El Idrissi", "s.elidrissi@usms.ac.ma", "Faculty@2026", User.Role.FACULTY,
                    "ENS-118", "Réseaux & Télécommunications"),
            new DemoUser("Amal Nekhdou", "a.nekhdou@usms.ac.ma", "Student@2026", User.Role.STUDENT,
                    "ETU-2026-004", "Génie Informatique"),
            new DemoUser("Youssef Amrani", "y.amrani@usms.ac.ma", "Student@2026", User.Role.STUDENT,
                    "ETU-2026-019", "Génie Électrique")
    );

    private User toUser(DemoUser demo) {
        return User.builder()
                .name(demo.name())
                .email(demo.email())
                .password(passwordEncoder.encode(demo.rawPassword()))
                .role(demo.role())
                .studentId(demo.studentId())
                .department(demo.department())
                .isActive(true)
                .build();
    }

    // ── Salles (types = codes acceptés par l'API : room, lab, auditorium…) ──

    private static List<Facility> demoFacilities() {
        return List.of(
                facility("Amphithéâtre Ibn Khaldoun", "Bâtiment A - Rez-de-chaussée", 180,
                        "Grand amphithéâtre équipé pour les conférences, soutenances et cours magistraux.",
                        List.of("Vidéoprojecteur 4K", "Sonorisation", "Micros sans fil", "Wi-Fi", "Climatisation"),
                        "auditorium", "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=900&q=80",
                        true, true),
                facility("Salle de Conférence Al Khawarizmi", "Bâtiment Principal - 1er étage", 60,
                        "Espace modulable dédié aux séminaires, réunions pédagogiques et ateliers.",
                        List.of("Écran interactif", "Visioconférence", "Wi-Fi", "Tableau blanc"),
                        "room", "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80",
                        true, true),
                facility("Laboratoire DevOps & Cloud", "Bloc Informatique - Salle B12", 32,
                        "Laboratoire informatique avec postes dédiés aux TP Docker, Kubernetes et CI/CD.",
                        List.of("32 Postes Linux", "Vidéoprojecteur", "Fibre optique", "Climatisation"),
                        "lab", "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=900&q=80",
                        true, true),
                facility("Laboratoire Réseaux Cisco", "Bloc Informatique - Salle B08", 24,
                        "Salle équipée de baies de brassage et équipements réseau pour travaux pratiques.",
                        List.of("Baies Cisco", "Vidéoprojecteur", "Wi-Fi"),
                        "lab", "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80",
                        false, true),
                facility("Salle Collaborative S1", "Bibliothèque Universitaire - Niveau 2", 16,
                        "Espace calme pour réunions de projets étudiants et révisions en groupe.",
                        List.of("Tableau blanc", "Écran HDMI", "Wi-Fi", "Prises multiples"),
                        "study_room", "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80",
                        false, true),
                facility("Salle Séminaire C204", "Bâtiment C - 2ème étage", 40,
                        "Salle de cours standard adaptée aux TD, présentations et examens.",
                        List.of("Vidéoprojecteur", "Tableau magnétique", "Climatisation"),
                        "room", "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=900&q=80",
                        false, true),
                facility("Salle Multimédia M02", "Annexe B - Rez-de-chaussée", 20,
                        "Salle temporairement désactivée pour mise à niveau des équipements audiovisuels.",
                        List.of("Système audio", "Vidéoprojecteur"),
                        "lab", "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=80",
                        true, false)
        );
    }

    private static Facility facility(String name, String location, int capacity, String description,
                                     List<String> amenities, String type, String imageUrl,
                                     boolean requiresApproval, boolean active) {
        return Facility.builder()
                .name(name)
                .location(location)
                .capacity(capacity)
                .description(description)
                .amenities(new ArrayList<>(amenities))
                .facilityType(type)
                .imageUrl(imageUrl)
                .requiresApproval(requiresApproval)
                .isActive(active)
                .build();
    }

    // ── Réservations (uniquement sur les salles créées pendant cette exécution) ──

    private static List<Booking> demoBookings(Map<String, User> users, Map<String, Facility> facilities) {
        LocalDate today = LocalDate.now();
        List<Booking> bookings = new ArrayList<>();
        addBooking(bookings, users, facilities, "k.bennani@usms.ac.ma", "Amphithéâtre Ibn Khaldoun",
                today.plusDays(1), 9, 0, 12, 0, Booking.Status.PENDING,
                "Conférence d'ouverture : Architecture Cloud & DevOps", 140, null);
        addBooking(bookings, users, facilities, "a.nekhdou@usms.ac.ma", "Laboratoire DevOps & Cloud",
                today.plusDays(1), 14, 0, 17, 0, Booking.Status.PENDING,
                "Atelier pratique CI/CD Jenkins & Kubernetes - Club Informatique", 28, null);
        addBooking(bookings, users, facilities, "s.elidrissi@usms.ac.ma", "Salle de Conférence Al Khawarizmi",
                today.plusDays(2), 10, 0, 12, 30, Booking.Status.PENDING,
                "Soutenance de projets PFE - Filière Réseaux", 45, null);
        addBooking(bookings, users, facilities, "k.bennani@usms.ac.ma", "Laboratoire DevOps & Cloud",
                today.plusDays(3), 8, 30, 11, 30, Booking.Status.CONFIRMED,
                "TP Docker & Conteneurisation - S5", 30, "Validé par l'administration pour le module DevOps.");
        addBooking(bookings, users, facilities, "a.nekhdou@usms.ac.ma", "Salle Collaborative S1",
                today.plusDays(2), 15, 0, 17, 0, Booking.Status.CONFIRMED,
                "Réunion de sprint SmartCampus", 8, null);
        addBooking(bookings, users, facilities, "y.amrani@usms.ac.ma", "Laboratoire Réseaux Cisco",
                today.plusDays(4), 9, 0, 11, 0, Booking.Status.CONFIRMED,
                "Préparation certification CCNA", 18, null);
        addBooking(bookings, users, facilities, "y.amrani@usms.ac.ma", "Amphithéâtre Ibn Khaldoun",
                today.plusDays(5), 14, 0, 18, 0, Booking.Status.REJECTED,
                "Tournoi e-sport étudiant", 120,
                "Amphithéâtre réservé aux activités académiques durant cette semaine.");
        addBooking(bookings, users, facilities, "s.elidrissi@usms.ac.ma", "Salle Séminaire C204",
                today.plusDays(3), 14, 0, 16, 0, Booking.Status.CANCELLED,
                "Séance de rattrapage reportée", 35, null);
        return bookings;
    }

    private static void addBooking(List<Booking> target, Map<String, User> users, Map<String, Facility> facilities,
                                   String email, String facilityName, LocalDate date,
                                   int startH, int startM, int endH, int endM, Booking.Status status,
                                   String purpose, int attendees, String adminNotes) {
        User user = users.get(email);
        Facility facility = facilities.get(facilityName);
        if (user == null || facility == null) {
            return;
        }
        target.add(Booking.builder()
                .user(user)
                .facility(facility)
                .date(date)
                .startTime(LocalTime.of(startH, startM))
                .endTime(LocalTime.of(endH, endM))
                .status(status)
                .purpose(purpose)
                .attendees(attendees)
                .adminNotes(adminNotes)
                .build());
    }
}
