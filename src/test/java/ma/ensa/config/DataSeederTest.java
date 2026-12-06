package ma.ensa.config;

import ma.ensa.entity.Booking;
import ma.ensa.entity.Facility;
import ma.ensa.entity.User;
import ma.ensa.repository.BookingRepository;
import ma.ensa.repository.FacilityRepository;
import ma.ensa.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.SimpleTransactionStatus;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DataSeederTest {

    private static final Set<String> API_TYPES =
            Set.of("room", "lab", "auditorium", "study_room", "sports", "gym", "other");

    @Mock private UserRepository userRepository;
    @Mock private FacilityRepository facilityRepository;
    @Mock private BookingRepository bookingRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private PlatformTransactionManager transactionManager;

    private DataSeeder seeder;

    @BeforeEach
    void setUp() {
        when(transactionManager.getTransaction(any())).thenReturn(new SimpleTransactionStatus());
        seeder = new DataSeeder(userRepository, facilityRepository, bookingRepository,
                passwordEncoder, transactionManager);
    }

    @Test
    void seedsUsersFacilitiesAndBookingsOnEmptyDatabase() {
        when(userRepository.findByEmail(anyString())).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(passwordEncoder.encode(anyString())).thenAnswer(inv -> "$2a$hash-" + inv.getArgument(0));
        when(facilityRepository.findAll()).thenReturn(List.of());
        when(facilityRepository.save(any(Facility.class))).thenAnswer(inv -> inv.getArgument(0));

        DataSeeder.SeedResult result = seeder.seed();

        assertThat(result.users()).isEqualTo(5);
        assertThat(result.facilities()).isEqualTo(7);
        assertThat(result.bookings()).isEqualTo(8);

        ArgumentCaptor<User> users = ArgumentCaptor.forClass(User.class);
        verify(userRepository, times(5)).save(users.capture());
        assertThat(users.getAllValues())
                .anyMatch(u -> u.getRole() == User.Role.ADMIN && DataSeeder.ADMIN_EMAIL.equals(u.getEmail()))
                .allMatch(u -> u.getPassword().startsWith("$2") && u.isActive());

        ArgumentCaptor<Facility> facilities = ArgumentCaptor.forClass(Facility.class);
        verify(facilityRepository, times(7)).save(facilities.capture());
        assertThat(facilities.getAllValues())
                .allMatch(f -> API_TYPES.contains(f.getFacilityType()), "types compatibles avec l'API Salles")
                .anyMatch(Facility::isActive)
                .anyMatch(f -> !f.isActive());

        List<Booking> bookings = capturedBookings();
        assertThat(bookings).hasSize(8);
        assertThat(bookings).extracting(Booking::getStatus).contains(
                Booking.Status.PENDING, Booking.Status.CONFIRMED, Booking.Status.REJECTED, Booking.Status.CANCELLED);
        assertThat(bookings).allSatisfy(b -> {
            assertThat(b.getStartTime()).isBefore(b.getEndTime());
            assertThat(b.getAttendees()).isLessThanOrEqualTo(b.getFacility().getCapacity());
            assertThat(b.getUser()).isNotNull();
        });
    }

    @Test
    void insertsNothingWhenDemoDataAlreadyExists() {
        when(userRepository.findByEmail(anyString()))
                .thenAnswer(inv -> Optional.of(User.builder().email(inv.getArgument(0)).build()));
        List<Facility> existing = new ArrayList<>();
        for (String name : List.of("Amphithéâtre Ibn Khaldoun", "salle de conférence al khawarizmi",
                "Laboratoire DevOps & Cloud", "Laboratoire Réseaux Cisco", "Salle Collaborative S1",
                " Salle Séminaire C204 ", "Salle Multimédia M02")) {
            existing.add(Facility.builder().name(name).build());
        }
        when(facilityRepository.findAll()).thenReturn(existing);

        DataSeeder.SeedResult result = seeder.seed();

        assertThat(result).isEqualTo(new DataSeeder.SeedResult(0, 0, 0));
        verify(userRepository, never()).save(any());
        verify(facilityRepository, never()).save(any());
        verify(passwordEncoder, never()).encode(anyString());
        assertThat(capturedBookings()).isEmpty();
        verify(userRepository, never()).delete(any());
        verify(facilityRepository, never()).deleteAll();
        verify(bookingRepository, never()).deleteAll();
    }

    @Test
    void neverAddsBookingsToFacilitiesThatAlreadyExisted() {
        when(userRepository.findByEmail(anyString())).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(passwordEncoder.encode(anyString())).thenReturn("$2a$hash");
        // Seule l'amphithéâtre existe déjà : ses 2 réservations de démo ne doivent pas être créées.
        when(facilityRepository.findAll()).thenReturn(List.of(Facility.builder().name("Amphithéâtre Ibn Khaldoun").build()));
        when(facilityRepository.save(any(Facility.class))).thenAnswer(inv -> inv.getArgument(0));

        DataSeeder.SeedResult result = seeder.seed();

        assertThat(result.facilities()).isEqualTo(6);
        assertThat(result.bookings()).isEqualTo(6);
        assertThat(capturedBookings())
                .noneMatch(b -> "Amphithéâtre Ibn Khaldoun".equals(b.getFacility().getName()));
    }

    @SuppressWarnings("unchecked")
    private List<Booking> capturedBookings() {
        ArgumentCaptor<List<Booking>> captor = ArgumentCaptor.forClass(List.class);
        verify(bookingRepository).saveAll(captor.capture());
        return captor.getValue();
    }
}
