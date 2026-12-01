using BoulderLog.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace BoulderLog.Api.Data;

public class BoulderLogContext : DbContext
{
    public BoulderLogContext(DbContextOptions<BoulderLogContext> options) : base(options)
    {
    }

    public DbSet<Gym> Gyms => Set<Gym>();
    public DbSet<ClimbingRoute> Routes => Set<ClimbingRoute>();
    public DbSet<Ascent> Ascents => Set<Ascent>();
    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Gym>(gym =>
        {
            gym.HasIndex(g => g.Name);
            gym.HasMany(g => g.Routes)
                .WithOne(r => r.Gym!)
                .HasForeignKey(r => r.GymId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ClimbingRoute>(route =>
        {
            route.ToTable("routes");
            route.HasIndex(r => new { r.GymId, r.Name }).IsUnique();
            route.HasMany(r => r.Ascents)
                .WithOne(a => a.Route!)
                .HasForeignKey(a => a.RouteId)
                .OnDelete(DeleteBehavior.Cascade);
            // Deleting a setter must not wipe the routes they set.
            route.HasOne(r => r.Setter)
                .WithMany(u => u.SetRoutes)
                .HasForeignKey(r => r.SetterId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Ascent>(ascent =>
        {
            ascent.Property(a => a.Style).HasConversion<string>().HasMaxLength(20);
            ascent.HasOne(a => a.User)
                .WithMany(u => u.Ascents)
                .HasForeignKey(a => a.UserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<User>(user =>
        {
            user.Property(u => u.Role).HasConversion<string>().HasMaxLength(20);
            user.HasIndex(u => u.Username).IsUnique();
        });

        modelBuilder.Entity<RefreshToken>(token =>
        {
            token.HasIndex(t => t.TokenHash).IsUnique();
            token.HasOne(t => t.User)
                .WithMany()
                .HasForeignKey(t => t.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        Seed(modelBuilder);
    }

    private static void Seed(ModelBuilder modelBuilder)
    {
        var created = new DateTime(2024, 9, 1, 8, 0, 0, DateTimeKind.Utc);

        // HasData needs fixed values, so these BCrypt hashes were generated once and pasted in.
        // Passwords follow <username>Pass123! and are listed in README.md.

        modelBuilder.Entity<User>().HasData(
            new User { Id = 1, Username = "marius.j", PasswordHash = "$2a$11$EDKlevGkNCOn3YSfwTU4keEP0LEISIb4MlE96DKooSJkbfpH07D8S", Email = "marius.jankauskas@boulderlog.lt", FullName = "Marius Jankauskas", Role = UserRole.Setter, CreatedAt = created },
            new User { Id = 2, Username = "egle.p", PasswordHash = "$2a$11$lu9XtMwyVR8krc/.vQFSO.bOw1X4WbKryxkxQJerLpk8PSLhV/pzK", Email = "egle.petraityte@boulderlog.lt", FullName = "Eglė Petraitytė", Role = UserRole.Climber, CreatedAt = created },
            new User { Id = 3, Username = "tomas.u", PasswordHash = "$2a$11$5GIDmpm7si7iiU5Jex7W0.aXrjRyKtrjGwZ6w6FZFcSiVWPr8Wzgq", Email = "tomas.urbonas@boulderlog.lt", FullName = "Tomas Urbonas", Role = UserRole.Climber, CreatedAt = created },
            new User { Id = 4, Username = "ruta.s", PasswordHash = "$2a$11$7BeeozppDE8dB5tIn3mI4.fB1CFKibtCIb82a3JcuygjlbYVN137C", Email = "ruta.sabaliauskaite@boulderlog.lt", FullName = "Rūta Sabaliauskaitė", Role = UserRole.Setter, CreatedAt = created },
            new User { Id = 5, Username = "dovydas.k", PasswordHash = "$2a$11$f9XEWprcQn7B8T7H7Qr1iuQKPRYJVDx64ykvLyLoIvLR8h/dTaeei", Email = "dovydas.kazlauskas@boulderlog.lt", FullName = "Dovydas Kazlauskas", Role = UserRole.Admin, CreatedAt = created }
        );

        modelBuilder.Entity<Gym>().HasData(
            new Gym { Id = 1, Name = "Akmenų Siena", City = "Vilnius", Address = "Savanorių pr. 178, Vilnius", Description = "Didžiausia boulderingo salė Vilniuje su 450 m² laipiojimo ploto.", OpeningHours = "I-V 07:00-23:00, VI-VII 09:00-21:00", ImageUrl = "https://cdn.boulderlog.lt/gyms/akmenu-siena.jpg", CreatedAt = created },
            new Gym { Id = 2, Name = "Granito Zona", City = "Vilnius", Address = "Žirmūnų g. 68, Vilnius", Description = "Nedidelė salė su stipriu overhang sektoriumi ir campus board'u.", OpeningHours = "I-V 10:00-22:00, VI-VII 11:00-20:00", ImageUrl = "https://cdn.boulderlog.lt/gyms/granito-zona.jpg", CreatedAt = created },
            new Gym { Id = 3, Name = "Boulderynas", City = "Kaunas", Address = "Jonavos g. 254, Kaunas", Description = "Kauno boulderingo centras senoje gamyklos patalpoje, 6 m aukščio sienos.", OpeningHours = "I-V 08:00-23:00, VI-VII 10:00-21:00", ImageUrl = "https://cdn.boulderlog.lt/gyms/boulderynas.jpg", CreatedAt = created },
            new Gym { Id = 4, Name = "Uolos Klubas", City = "Klaipėda", Address = "Šilutės pl. 2, Klaipėda", Description = "Klubas prie uosto, daug plokščių sektorių pradedantiesiems.", OpeningHours = "I-V 09:00-22:00, VI 10:00-19:00", ImageUrl = "https://cdn.boulderlog.lt/gyms/uolos-klubas.jpg", CreatedAt = created },
            new Gym { Id = 5, Name = "Vertikalė", City = "Šiauliai", Address = "Tilžės g. 109, Šiauliai", Description = "Šiaulių laipiojimo salė su atnaujinamomis trasomis kas tris savaites.", OpeningHours = "I-V 12:00-22:00, VI-VII 10:00-18:00", ImageUrl = "https://cdn.boulderlog.lt/gyms/vertikale.jpg", CreatedAt = created }
        );

        modelBuilder.Entity<ClimbingRoute>().HasData(
            new ClimbingRoute { Id = 1, GymId = 1, SetterId = 1, Name = "Perkūno Kirtis", Grade = 6, Sector = "Overhang", HoldColour = "red", Description = "Galingas startas nuo dviejų crimp'ų, raktinis judesys į dinamišką pagriebimą.", SetDate = new DateOnly(2025, 9, 5), StrippedDate = null, IsActive = true },
            new ClimbingRoute { Id = 2, GymId = 1, SetterId = 1, Name = "Smėlio Laikrodis", Grade = 3, Sector = "Slab", HoldColour = "yellow", Description = "Techninė plokštuma, viskas ant kojų tikslumo.", SetDate = new DateOnly(2025, 9, 5), StrippedDate = null, IsActive = true },
            new ClimbingRoute { Id = 3, GymId = 1, SetterId = 4, Name = "Vilko Dantys", Grade = 8, Sector = "Cave", HoldColour = "black", Description = "Salės projektas: heel hook urve ir ilgas judesys į slopery top'ą.", SetDate = new DateOnly(2025, 8, 20), StrippedDate = null, IsActive = true },
            new ClimbingRoute { Id = 4, GymId = 1, SetterId = 1, Name = "Rudens Lietus", Grade = 4, Sector = "Vertical", HoldColour = "blue", Description = "Ilga trasa su aiškia seka, gera ištvermės treniruotė.", SetDate = new DateOnly(2025, 7, 1), StrippedDate = new DateOnly(2025, 8, 15), IsActive = false },
            new ClimbingRoute { Id = 5, GymId = 2, SetterId = 4, Name = "Geležinis Vilkas", Grade = 7, Sector = "Overhang", HoldColour = "green", Description = "Trys toe hook'ai iš eilės, baigiasi mantle judesiu.", SetDate = new DateOnly(2025, 9, 12), StrippedDate = null, IsActive = true },
            new ClimbingRoute { Id = 6, GymId = 2, SetterId = 4, Name = "Pilkas Rytas", Grade = 2, Sector = "Slab", HoldColour = "pink", Description = "Įvadinė trasa naujokams, dideli griebimai.", SetDate = new DateOnly(2025, 9, 12), StrippedDate = null, IsActive = true },
            new ClimbingRoute { Id = 7, GymId = 3, SetterId = 1, Name = "Nemuno Kilpa", Grade = 5, Sector = "Arete", HoldColour = "orange", Description = "Darbas ant briaunos, reikia kūno įtempimo per visą trasą.", SetDate = new DateOnly(2025, 8, 28), StrippedDate = null, IsActive = true },
            new ClimbingRoute { Id = 8, GymId = 3, SetterId = 4, Name = "Ąžuolo Šaknys", Grade = 9, Sector = "Cave", HoldColour = "black", Description = "Sunkiausia salės trasa, du crux'ai ir jokio poilsio.", SetDate = new DateOnly(2025, 8, 28), StrippedDate = null, IsActive = true },
            new ClimbingRoute { Id = 9, GymId = 4, SetterId = 4, Name = "Jūros Banga", Grade = 4, Sector = "Vertical", HoldColour = "blue", Description = "Banguota seka su dviem pusiausvyros judesiais.", SetDate = new DateOnly(2025, 9, 1), StrippedDate = null, IsActive = true },
            new ClimbingRoute { Id = 10, GymId = 4, SetterId = 1, Name = "Kopų Smėlis", Grade = 1, Sector = "Slab", HoldColour = "yellow", Description = "Pirmoji trasa vaikams ir pradedantiesiems.", SetDate = new DateOnly(2025, 9, 1), StrippedDate = null, IsActive = true },
            new ClimbingRoute { Id = 11, GymId = 5, SetterId = 1, Name = "Saulės Laikrodis", Grade = 6, Sector = "Overhang", HoldColour = "red", Description = "Kampinė trasa su netikėtu kojos perstatymu viduryje.", SetDate = new DateOnly(2025, 9, 20), StrippedDate = null, IsActive = true },
            new ClimbingRoute { Id = 12, GymId = 5, SetterId = 4, Name = "Šiaurės Vėjas", Grade = 7, Sector = "Cave", HoldColour = "green", Description = "Trasa su dviem heel hook'ais ir ilgu pagriebimu į finišą.", SetDate = new DateOnly(2025, 9, 20), StrippedDate = null, IsActive = true }
        );

        modelBuilder.Entity<Ascent>().HasData(
            new Ascent { Id = 1, RouteId = 1, UserId = 2, Attempts = 4, Style = AscentStyle.Top, Date = new DateOnly(2025, 9, 8), PersonalGrade = 6, Comment = "Raktinis judesys pavyko tik pakeitus kojos poziciją į dešinę." },
            new Ascent { Id = 2, RouteId = 1, UserId = 3, Attempts = 1, Style = AscentStyle.Flash, Date = new DateOnly(2025, 9, 10), PersonalGrade = 5, Comment = "Mačiau Eglės seką, todėl praėjau iš pirmo karto." },
            new Ascent { Id = 3, RouteId = 2, UserId = 2, Attempts = 1, Style = AscentStyle.Flash, Date = new DateOnly(2025, 9, 8), PersonalGrade = 3, Comment = "Plokštuma kaip visada - lėtai ir ant kojų." },
            new Ascent { Id = 4, RouteId = 3, UserId = 3, Attempts = 12, Style = AscentStyle.Zone, Date = new DateOnly(2025, 9, 14), PersonalGrade = null, Comment = "Pasiekiau zoną, bet iš urvo išlipti jėgų nebeliko." },
            new Ascent { Id = 5, RouteId = 3, UserId = 2, Attempts = 9, Style = AscentStyle.Zone, Date = new DateOnly(2025, 9, 15), PersonalGrade = null, Comment = "Heel hook slysta, reikia kitų batų." },
            new Ascent { Id = 6, RouteId = 5, UserId = 3, Attempts = 6, Style = AscentStyle.Top, Date = new DateOnly(2025, 9, 18), PersonalGrade = 7, Comment = "Mantle judesys sunkesnis nei atrodo iš apačios." },
            new Ascent { Id = 7, RouteId = 6, UserId = 2, Attempts = 1, Style = AscentStyle.Flash, Date = new DateOnly(2025, 9, 18), PersonalGrade = 2, Comment = "Gera apšilimo trasa." },
            new Ascent { Id = 8, RouteId = 7, UserId = 2, Attempts = 3, Style = AscentStyle.Top, Date = new DateOnly(2025, 9, 2), PersonalGrade = 5, Comment = "Briauna reikalauja įtempimo, bet seka logiška." },
            new Ascent { Id = 9, RouteId = 8, UserId = 3, Attempts = 15, Style = AscentStyle.Zone, Date = new DateOnly(2025, 9, 3), PersonalGrade = null, Comment = "Antras crux'as kol kas neįveikiamas." },
            new Ascent { Id = 10, RouteId = 9, UserId = 5, Attempts = 2, Style = AscentStyle.Top, Date = new DateOnly(2025, 9, 6), PersonalGrade = 4, Comment = "Pusiausvyros judesiai lengvesni aukštesniems." },
            new Ascent { Id = 11, RouteId = 10, UserId = 5, Attempts = 1, Style = AscentStyle.Flash, Date = new DateOnly(2025, 9, 6), PersonalGrade = 1, Comment = "Trasa skirta pradedantiesiems, bet gera kojų technikai." },
            new Ascent { Id = 12, RouteId = 11, UserId = 3, Attempts = 5, Style = AscentStyle.Top, Date = new DateOnly(2025, 9, 25), PersonalGrade = 6, Comment = "Kojos perstatymas viduryje - visa trasos esmė." }
        );
    }
}
