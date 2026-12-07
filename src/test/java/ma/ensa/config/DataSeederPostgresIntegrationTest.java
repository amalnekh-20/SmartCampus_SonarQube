package ma.ensa.config;

import ma.ensa.repository.BookingRepository;
import ma.ensa.repository.FacilityRepository;
import ma.ensa.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Vérifie sur une vraie base PostgreSQL que le DataSeeder est idempotent.
 * Activé seulement si TEST_DATABASE_URL est défini (même convention que BookingServiceIntegrationTest) ;
 * la transaction de test est annulée à la fin, la base n'est donc pas modifiée.
 */
@SpringBootTest
@Transactional
@EnabledIfEnvironmentVariable(named = "TEST_DATABASE_URL", matches = ".+")
class DataSeederPostgresIntegrationTest {

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("TEST_DATABASE_URL"));
        registry.add("spring.datasource.username", () -> envOr("TEST_DATABASE_USERNAME", "smart"));
        registry.add("spring.datasource.password", () -> envOr("TEST_DATABASE_PASSWORD", "Psg@2225"));
    }

    private static String envOr(String name, String fallback) {
        String value = System.getenv(name);
        return value == null || value.isBlank() ? fallback : value;
    }

    @Autowired private UserRepository userRepository;
    @Autowired private FacilityRepository facilityRepository;
    @Autowired private BookingRepository bookingRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private PlatformTransactionManager transactionManager;

    @Test
    void secondRunInsertsNothing() {
        // Instancié à la main : le runner (app.seed.enabled) reste désactivé, rien n'est validé hors transaction.
        DataSeeder dataSeeder = new DataSeeder(userRepository, facilityRepository, bookingRepository,
                passwordEncoder, transactionManager);
        dataSeeder.seed();
        long users = userRepository.count();
        long facilities = facilityRepository.count();
        long bookings = bookingRepository.count();

        assertThat(userRepository.findByEmail(DataSeeder.ADMIN_EMAIL)).isPresent();
        assertThat(facilities).isGreaterThanOrEqualTo(7);

        DataSeeder.SeedResult second = dataSeeder.seed();

        assertThat(second).isEqualTo(new DataSeeder.SeedResult(0, 0, 0));
        assertThat(userRepository.count()).isEqualTo(users);
        assertThat(facilityRepository.count()).isEqualTo(facilities);
        assertThat(bookingRepository.count()).isEqualTo(bookings);
    }
}
