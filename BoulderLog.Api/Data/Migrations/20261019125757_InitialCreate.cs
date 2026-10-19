using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace BoulderLog.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "gyms",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    city = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    address = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    opening_hours = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    image_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_gyms", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "users",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    username = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    email = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    full_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    role = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_users", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "routes",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    gym_id = table.Column<int>(type: "integer", nullable: false),
                    setter_id = table.Column<int>(type: "integer", nullable: false),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    grade = table.Column<int>(type: "integer", nullable: false),
                    sector = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    hold_colour = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    set_date = table.Column<DateOnly>(type: "date", nullable: false),
                    stripped_date = table.Column<DateOnly>(type: "date", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_routes", x => x.id);
                    table.ForeignKey(
                        name: "fk_routes_gyms_gym_id",
                        column: x => x.gym_id,
                        principalTable: "gyms",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_routes_users_setter_id",
                        column: x => x.setter_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ascents",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    route_id = table.Column<int>(type: "integer", nullable: false),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    attempts = table.Column<int>(type: "integer", nullable: false),
                    style = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    date = table.Column<DateOnly>(type: "date", nullable: false),
                    personal_grade = table.Column<int>(type: "integer", nullable: true),
                    comment = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_ascents", x => x.id);
                    table.ForeignKey(
                        name: "fk_ascents_routes_route_id",
                        column: x => x.route_id,
                        principalTable: "routes",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_ascents_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.InsertData(
                table: "gyms",
                columns: new[] { "id", "address", "city", "created_at", "description", "image_url", "name", "opening_hours" },
                values: new object[,]
                {
                    { 1, "Savanorių pr. 178, Vilnius", "Vilnius", new DateTime(2024, 9, 1, 8, 0, 0, 0, DateTimeKind.Utc), "Didžiausia boulderingo salė Vilniuje su 450 m² laipiojimo ploto.", "https://cdn.boulderlog.lt/gyms/akmenu-siena.jpg", "Akmenų Siena", "I-V 07:00-23:00, VI-VII 09:00-21:00" },
                    { 2, "Žirmūnų g. 68, Vilnius", "Vilnius", new DateTime(2024, 9, 1, 8, 0, 0, 0, DateTimeKind.Utc), "Nedidelė salė su stipriu overhang sektoriumi ir campus board'u.", "https://cdn.boulderlog.lt/gyms/granito-zona.jpg", "Granito Zona", "I-V 10:00-22:00, VI-VII 11:00-20:00" },
                    { 3, "Jonavos g. 254, Kaunas", "Kaunas", new DateTime(2024, 9, 1, 8, 0, 0, 0, DateTimeKind.Utc), "Kauno boulderingo centras senoje gamyklos patalpoje, 6 m aukščio sienos.", "https://cdn.boulderlog.lt/gyms/boulderynas.jpg", "Boulderynas", "I-V 08:00-23:00, VI-VII 10:00-21:00" },
                    { 4, "Šilutės pl. 2, Klaipėda", "Klaipėda", new DateTime(2024, 9, 1, 8, 0, 0, 0, DateTimeKind.Utc), "Klubas prie uosto, daug plokščių sektorių pradedantiesiems.", "https://cdn.boulderlog.lt/gyms/uolos-klubas.jpg", "Uolos Klubas", "I-V 09:00-22:00, VI 10:00-19:00" },
                    { 5, "Tilžės g. 109, Šiauliai", "Šiauliai", new DateTime(2024, 9, 1, 8, 0, 0, 0, DateTimeKind.Utc), "Šiaulių laipiojimo salė su atnaujinamomis trasomis kas tris savaites.", "https://cdn.boulderlog.lt/gyms/vertikale.jpg", "Vertikalė", "I-V 12:00-22:00, VI-VII 10:00-18:00" }
                });

            migrationBuilder.InsertData(
                table: "users",
                columns: new[] { "id", "created_at", "email", "full_name", "role", "username" },
                values: new object[,]
                {
                    { 1, new DateTime(2024, 9, 1, 8, 0, 0, 0, DateTimeKind.Utc), "marius.jankauskas@boulderlog.lt", "Marius Jankauskas", "Setter", "marius.j" },
                    { 2, new DateTime(2024, 9, 1, 8, 0, 0, 0, DateTimeKind.Utc), "egle.petraityte@boulderlog.lt", "Eglė Petraitytė", "Climber", "egle.p" },
                    { 3, new DateTime(2024, 9, 1, 8, 0, 0, 0, DateTimeKind.Utc), "tomas.urbonas@boulderlog.lt", "Tomas Urbonas", "Climber", "tomas.u" },
                    { 4, new DateTime(2024, 9, 1, 8, 0, 0, 0, DateTimeKind.Utc), "ruta.sabaliauskaite@boulderlog.lt", "Rūta Sabaliauskaitė", "Setter", "ruta.s" },
                    { 5, new DateTime(2024, 9, 1, 8, 0, 0, 0, DateTimeKind.Utc), "dovydas.kazlauskas@boulderlog.lt", "Dovydas Kazlauskas", "Admin", "dovydas.k" }
                });

            migrationBuilder.InsertData(
                table: "routes",
                columns: new[] { "id", "description", "grade", "gym_id", "hold_colour", "is_active", "name", "sector", "set_date", "setter_id", "stripped_date" },
                values: new object[,]
                {
                    { 1, "Galingas startas nuo dviejų crimp'ų, raktinis judesys į dinamišką pagriebimą.", 6, 1, "red", true, "Perkūno Kirtis", "Overhang", new DateOnly(2025, 9, 5), 1, null },
                    { 2, "Techninė plokštuma, viskas ant kojų tikslumo.", 3, 1, "yellow", true, "Smėlio Laikrodis", "Slab", new DateOnly(2025, 9, 5), 1, null },
                    { 3, "Salės projektas: heel hook urve ir ilgas judesys į slopery top'ą.", 8, 1, "black", true, "Vilko Dantys", "Cave", new DateOnly(2025, 8, 20), 4, null },
                    { 4, "Ilga trasa su aiškia seka, gera ištvermės treniruotė.", 4, 1, "blue", false, "Rudens Lietus", "Vertical", new DateOnly(2025, 7, 1), 1, new DateOnly(2025, 8, 15) },
                    { 5, "Trys toe hook'ai iš eilės, baigiasi mantle judesiu.", 7, 2, "green", true, "Geležinis Vilkas", "Overhang", new DateOnly(2025, 9, 12), 4, null },
                    { 6, "Įvadinė trasa naujokams, dideli griebimai.", 2, 2, "pink", true, "Pilkas Rytas", "Slab", new DateOnly(2025, 9, 12), 4, null },
                    { 7, "Darbas ant briaunos, reikia kūno įtempimo per visą trasą.", 5, 3, "orange", true, "Nemuno Kilpa", "Arete", new DateOnly(2025, 8, 28), 1, null },
                    { 8, "Sunkiausia salės trasa, du crux'ai ir jokio poilsio.", 9, 3, "black", true, "Ąžuolo Šaknys", "Cave", new DateOnly(2025, 8, 28), 4, null },
                    { 9, "Banguota seka su dviem pusiausvyros judesiais.", 4, 4, "blue", true, "Jūros Banga", "Vertical", new DateOnly(2025, 9, 1), 4, null },
                    { 10, "Pirmoji trasa vaikams ir pradedantiesiems.", 1, 4, "yellow", true, "Kopų Smėlis", "Slab", new DateOnly(2025, 9, 1), 1, null },
                    { 11, "Kampinė trasa su netikėtu kojos perstatymu viduryje.", 6, 5, "red", true, "Saulės Laikrodis", "Overhang", new DateOnly(2025, 9, 20), 1, null },
                    { 12, "Trasa su dviem heel hook'ais ir ilgu pagriebimu į finišą.", 7, 5, "green", true, "Šiaurės Vėjas", "Cave", new DateOnly(2025, 9, 20), 4, null }
                });

            migrationBuilder.InsertData(
                table: "ascents",
                columns: new[] { "id", "attempts", "comment", "date", "personal_grade", "route_id", "style", "user_id" },
                values: new object[,]
                {
                    { 1, 4, "Raktinis judesys pavyko tik pakeitus kojos poziciją į dešinę.", new DateOnly(2025, 9, 8), 6, 1, "Top", 2 },
                    { 2, 1, "Mačiau Eglės seką, todėl praėjau iš pirmo karto.", new DateOnly(2025, 9, 10), 5, 1, "Flash", 3 },
                    { 3, 1, "Plokštuma kaip visada - lėtai ir ant kojų.", new DateOnly(2025, 9, 8), 3, 2, "Flash", 2 },
                    { 4, 12, "Pasiekiau zoną, bet iš urvo išlipti jėgų nebeliko.", new DateOnly(2025, 9, 14), null, 3, "Zone", 3 },
                    { 5, 9, "Heel hook slysta, reikia kitų batų.", new DateOnly(2025, 9, 15), null, 3, "Zone", 2 },
                    { 6, 6, "Mantle judesys sunkesnis nei atrodo iš apačios.", new DateOnly(2025, 9, 18), 7, 5, "Top", 3 },
                    { 7, 1, "Gera apšilimo trasa.", new DateOnly(2025, 9, 18), 2, 6, "Flash", 2 },
                    { 8, 3, "Briauna reikalauja įtempimo, bet seka logiška.", new DateOnly(2025, 9, 2), 5, 7, "Top", 2 },
                    { 9, 15, "Antras crux'as kol kas neįveikiamas.", new DateOnly(2025, 9, 3), null, 8, "Zone", 3 },
                    { 10, 2, "Pusiausvyros judesiai lengvesni aukštesniems.", new DateOnly(2025, 9, 6), 4, 9, "Top", 5 },
                    { 11, 1, "Trasa skirta pradedantiesiems, bet gera kojų technikai.", new DateOnly(2025, 9, 6), 1, 10, "Flash", 5 },
                    { 12, 5, "Kojos perstatymas viduryje - visa trasos esmė.", new DateOnly(2025, 9, 25), 6, 11, "Top", 3 }
                });

            migrationBuilder.CreateIndex(
                name: "ix_ascents_route_id",
                table: "ascents",
                column: "route_id");

            migrationBuilder.CreateIndex(
                name: "ix_ascents_user_id",
                table: "ascents",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_gyms_name",
                table: "gyms",
                column: "name");

            migrationBuilder.CreateIndex(
                name: "ix_routes_gym_id_name",
                table: "routes",
                columns: new[] { "gym_id", "name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_routes_setter_id",
                table: "routes",
                column: "setter_id");

            migrationBuilder.CreateIndex(
                name: "ix_users_username",
                table: "users",
                column: "username",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ascents");

            migrationBuilder.DropTable(
                name: "routes");

            migrationBuilder.DropTable(
                name: "gyms");

            migrationBuilder.DropTable(
                name: "users");
        }
    }
}
