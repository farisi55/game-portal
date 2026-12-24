// ============================================================================
// src/data/seo-content.js — Editorial SEO/AEO content for Gimboot.
//
// All Indonesian-language landing copy, structured local-game details,
// category pages, and syndicated-game overrides live here so the Worker and
// the HTMLRewriter game renderer share one source of truth. Content is written
// for humans first: accurate controls, clear answers, and no thin auto-spam.
// ============================================================================

export const SITE_DESCRIPTION =
  'Gimboot adalah portal game online gratis berbahasa Indonesia. Mainkan game HTML5 dan game lokal pilihan langsung di browser tanpa install atau daftar akun.';

// Official social profiles were not found in the repository or site pages.
// Per the SEO guardrail, Organization JSON-LD omits sameAs entirely unless a
// verified official URL is added here.
export const SITE_SOCIAL_URLS = [];

// Stable publication date for third-party feed games (the site catalog launch
// baseline) so JSON-LD datePublished never changes between requests.
export const DEFAULT_FEED_DATE_PUBLISHED = '2026-08-28';

// ----------------------------------------------------------------------------
// Categories — five to eight routes backed by real catalog content.
// ----------------------------------------------------------------------------

export const CATEGORIES = [
  {
    slug: 'game-indonesia',
    name: 'Game Indonesia',
    title: 'Game Indonesia Gratis Online di Browser — Gimboot',
    metaDescription:
      'Kumpulan game lokal Indonesia gratis di Gimboot: Kicau Mania, Ayo ke Kopdes, Mobil MBG, Kejar Koruptor, Solitaire, Moba DOTA, dan Pawzle Maze. Langsung main tanpa install.',
    h1: 'Game Indonesia Gratis Tanpa Install di Gimboot',
    answerFirst:
      'Kategori Game Indonesia menghimpun tujuh game lokal buatan Gimboot yang bisa dimainkan gratis di browser tanpa install. Pilih game arcade santai, puzzle labirin, kartu klasik, atau MOBA 3D, lalu mulai bermain langsung dari ponsel maupun desktop. Gratis, tanpa iklan pihak ketiga, dan tanpa perlu daftar akun.',
    editorial: [
      'Gimboot menghadirkan koleksi game Indonesia yang dikembangkan dan dirawat langsung sebagai bagian dari portal. Berbeda dari katalog pihak ketiga yang bergantung pada feed eksternal, tujuh judul lokal ini dibuat dengan tema sehari-hari yang dekat dengan pemain Indonesia: burung kicau, belanja di kopdes, pengantaran makanan, kejar-kejaran koruptor, solitaire, MOBA fantasi, dan labirin kucing mencari ikan. Semuanya dapat dimainkan tanpa mengunduh aplikasi, tanpa membuat akun, dan tanpa biaya.',
      'Setiap game lokal memiliki gaya berbeda sehingga satu kategori ini cocok untuk suasana bermain yang berubah-ubah. Kicau Mania dan Ayo ke Kopdes cocok untuk sesicepat yang mengandalkan ritme dan refleks. Mobil MBG dan Kejar Koruptor memberi tantangan reaksi cepat dengan kontrol sederhana. Solitaire menyediakan permainan kartu santai yang lebih tenang, sementara Pawzle Maze menguji ketelitian menelusuri labirin satu jalur. Moba DOTA menawarkan pengalaman tiga dimensi yang lebih dalam dengan pilihan hero dan pertarungan tim melawan gelombang musuh.',
      'Karena seluruh game lokal berjalan di dalam browser, Anda bisa berpindah dari satu permainan ke permainan lain hanya dengan kembali ke halaman kategori atau beranda Gimboot. Di halaman masing-masing game tersedia ringkasan cara bermain, daftar kontrol yang akurat, tips singkat, serta pertanyaan umum agar pemain baru cepat memahami tujuan permainan. Tautan ke game serupa juga membantu menemukan variasi dengan genre atau tempo yang mirip.',
      'Kami menulis deskripsi setiap game lokal berdasarkan mekanik yang benar-benar ada di dalam permainannya, bukan sekadar menyalin kata kunci. Dengan begitu, kategori Game Indonesia bukan hanya etalase, tetapi juga panduan singkat untuk memilih game yang sesuai dengan waktu luang Anda. Gunakan navigasi kategori di bawah atau tautan permainan untuk mulai menjelajah.',
      'Setiap halaman game lokal memuat ringkasan jawaban singkat, penjelasan kontrol lengkap, tips bermain yang bisa langsung diterapkan, dan pertanyaan umum yang menjawab kendala pemula. Jika Anda baru pertama kali datang, mulailah dari Kicau Mania atau Ayo ke Kopdes untuk permainan satu tombol, lanjutkan ke Pawzle Maze untuk teka-teki yang lebih tenang, atau pilih Moba DOTA bila mencari tantangan pertempuran tiga dimensi.',
    ],
    localIds: [
      'local-kicau-mania',
      'local-ayo-kopdes',
      'local-mobil-mbg',
      'local-kejar-koruptor',
      'local-solitaire',
      'local-moba',
      'local-pawzle-maze',
    ],
    matchPatterns: [],
  },
  {
    slug: 'arcade',
    name: 'Arcade',
    title: 'Game Arcade Online Gratis di Browser — Gimboot',
    metaDescription:
      'Main game arcade online gratis di Gimboot: kejar skor, hindari rintangan, dan mainkan game arcade lokal maupun pilihan tanpa install di browser.',
    h1: 'Game Arcade Online Gratis Tanpa Install',
    answerFirst:
      'Kategori Arcade berisi game aksi cepat yang langsung dimainkan di browser. Kuasai ritme, hindari rintangan, kumpulkan skor, lalu ulangi untuk memperbaiki rekor pribadi. Cocok untuk sesi singkat di ponsel maupun desktop tanpa perlu instal aplikasi. Sebagian besar game cukup dimainkan dengan satu tombol atau sentuhan.',
    editorial: [
      'Game arcade identik dengan permainan singkat yang mudah dimulai tetapi sulit dikuasai. Di Gimboot, kategori Arcade menghimpun judul-judul yang mengandalkan refleks, ketepatan waktu, dan pengenalan pola. Sebagian besar dapat dimainkan hanya dengan satu tombol, tombol arah, atau sentuhan di layar, sehingga pintu masuknya rendah namun ruang untuk meningkatkan skor tetap luas.',
      'Beberapa game arcade lokal di kategori ini membawa tema khas Indonesia. Kicau Mania mengajak Anda mengepakkan sayap burung melewati rintangan bambu, sedangkan Ayo ke Kopdes mengubah perjalanan ke minimarket desa menjadi lari lintas rintangan. Ada pula Mobil MBG yang menantang Anda menyetir sambil mengumpulkan kotak makanan di tiga lajur, dan Kejar Koruptor yang memadukan perpindahan lajur dengan lompatan untuk menghindari kejaran polisi. Pada setiap halaman game tersedia penjelasan kontrol dan tips agar pemain baru tidak bingung memulai.',
      'Selain judul lokal, halaman Arcade juga menampilkan game dari katalog HTML5 pilihan yang penamaannya masuk kategori arcade, aksi, atau casual. Pola bermainnya bervariasi, mulai dari menghindari halangan berulang hingga menembak sasaran dan bertahan selama mungkin. Karena seluruh game dimuat di dalam iframe yang aman dan tidak memerlukan pemasangan, Anda bisa mencoba beberapa judul dalam sekali kunjungan lalu kembali ke permainan favorit kapan saja.',
      'Untuk menikmati kategori ini, mulailah dari satu game yang tempo awalnya terasa nyaman. Perhatikan ritme rintangan, jangan menekan tombol terlalu cepat, dan beri jeda untuk memahami pola sebelum mengejar skor tinggi. Jika ingin tantangan berbeda, gunakan tautan kategori lain di bagian bawah halaman atau panah kembali ke katalog utama Gimboot.',
      'Halaman kategori Arcade diperbarui mengikuti ketersediaan katalog game HTML5, sementara empat game arcade lokal selalu dapat dimainkan selama situs berjalan. Anda tidak perlu membuat akun untuk menyimpan rekor karena skor terbaik lokal disimpan di perangkat. Cukup pilih kartu game, tekan tombol main, dan nikmati permainan di dalam browser tanpa gangguan aplikasi tambahan. Semua tautan permainan menggunakan alamat kanonis yang sama sehingga mudah dibagikan ke teman.',
    ],
    localIds: [
      'local-kicau-mania',
      'local-ayo-kopdes',
      'local-mobil-mbg',
      'local-kejar-koruptor',
    ],
    matchPatterns: [
      /arcade/i,
      /action/i,
      /casual/i,
      /hyper.?casual/i,
      /shooter/i,
      /shooting/i,
      /endless/i,
      /runner/i,
      /platform/i,
      /jump/i,
    ],
  },
  {
    slug: 'puzzle',
    name: 'Puzzle',
    title: 'Game Puzzle Online Gratis di Browser — Gimboot',
    metaDescription:
      'Main game puzzle online gratis di Gimboot. Latih logika, amati pola, dan selesaikan teka-teki serta labirin langsung di browser tanpa install.',
    h1: 'Game Puzzle Online Gratis untuk Melatih Logika',
    answerFirst:
      'Kategori Puzzle menyediakan game teka-teki dan labirin gratis yang bisa dimainkan langsung di browser. Amati pola, uji logika, dan temukan langkah yang tepat untuk menyelesaikan setiap level, mulai dari teka-teki santai hingga labirin yang menantang. Tanpa tekanan waktu ketat, Anda bisa berpikir tenang sambil menikmati setiap tantangan.',
    editorial: [
      'Game puzzle memberi jeda dari permainan yang menuntut kecepatan tinggi. Di kategori ini, pemain diajak mengamati papan, membaca pola, dan mengambil keputusan bertahap. Tidak ada tekanan waktu yang ketat pada banyak judul, sehingga Anda dapat berpikir tenang sambil tetap merasakan kepuasan ketika sebuah teka-teki akhirnya terpecahkan.',
      'Salah satu andalan lokal di kategori ini adalah Pawzle Maze. Game ini menempatkan Miko si kucing di labirin yang hanya memiliki satu jalur benar menuju ikan. Ada lima tingkat kesulitan, dari Easy berukuran 7 × 7 hingga Nightmare berukuran 34 × 34, sehingga pemain dapat menaikkan tantangan secara bertahap. Kontrolnya mendukung tombol panah, WASD, sentuhan, dan geser di layar, sementara waktu terbaik tersimpan di perangkat Anda.',
      'Selain Pawzle Maze, halaman Puzzle juga memuat game teka-teki dari katalog HTML5 yang mencakup pencocokan, logika, dan tantangan otak lainnya. Setiap game memiliki aturan yang dijelaskan di halaman masing-masing, termasuk ringkasan cara bermain dan tips singkat. Anda dapat mencoba beberapa variasi tanpa perlu memasang aplikasi atau membuat akun, lalu memilih yang paling sesuai dengan gaya berpikir Anda.',
      'Tips bermain puzzle di Gimboot: luangkan beberapa detik untuk melihat keseluruhan papan sebelum mengambil langkah pertama, utamakan langkah yang membuka ruang baru atau mengungkap petunjuk, dan jangan ragu mengulang level untuk memperbaiki waktu atau jumlah langkah. Jika ingin suasana yang lebih cepat, kunjungi kategori Arcade atau Balap melalui tautan navigasi kategori.',
      'Pawzle Maze misalnya mengajarkan pentingnya menelusuri kembali jalan buntu tanpa panik, sedangkan teka-teki pencocokan melatih kemampuan mengenali pola dan mengambil keputusan kecil yang berdampak besar. Karena semua game puzzle di sini berjalan di browser, Anda dapat berpindah perangkat atau melanjutkan sesi kapan pun tanpa proses pemasangan. Pilih tingkat kesulitan yang sesuai, nikmati prosesnya, dan jadikan kategori ini tempat berlatih logika sehari-hari. Setiap permainan memiliki penjelasan kontrol yang berbeda, jadi sempatkan membaca sekilas sebelum mulai. Anda juga dapat mencoba tingkat kesulitan rendah lebih dahulu untuk mengenali pola labirin dan ritme gerakan.',
    ],
    localIds: ['local-pawzle-maze'],
    matchPatterns: [
      /puzzle/i,
      /match/i,
      /logic/i,
      /maze/i,
      /labirin/i,
      /brain/i,
      /trivia/i,
      /word/i,
      /board/i,
    ],
  },
  {
    slug: 'kartu',
    name: 'Kartu',
    title: 'Game Kartu Online Gratis di Browser — Gimboot',
    metaDescription:
      'Main game kartu online gratis di Gimboot, termasuk Solitaire Klondike lengkap dengan hint, undo, dan pilihan Draw 1 atau Draw 3. Tanpa install.',
    h1: 'Game Kartu Online Gratis di Browser',
    answerFirst:
      'Kategori Kartu berisi permainan kartu gratis yang bisa langsung dimainkan di browser. Susun kartu dengan strategi, baca peluang, dan nikmati permainan klasik seperti Solitaire tanpa perlu mengunduh aplikasi atau mendaftar akun. Cocok untuk sesi santai yang menenangkan sambil tetap melatih logika.',
    editorial: [
      'Permainan kartu memiliki daya tarik yang berbeda dari game aksi karena lebih menekankan perencanaan dan kesabaran. Di Gimboot, kategori Kartu disiapkan untuk pemain yang mencari sesi santai namun tetap menantang secara strategi. Anda dapat membuka halaman game, langsung bermain, dan kembali kapan saja tanpa kehilangan kemudahan akses karena semuanya berjalan di browser.',
      'Game utama di kategori ini adalah Solitaire Klondike lokal. Permainan menggunakan tumpukan standar Klondike dengan pilihan Draw 1 atau Draw 3, tombol undo, petunjuk langkah, penyelesaian otomatis saat posisi sudah aman, serta efek suara. Skor, jumlah langkah, dan waktu ditampilkan di layar, sementara rekor terbaik tersimpan di perangkat melalui localStorage. Kontrolnya mendukung klik, ketuk, dan seret kartu sehingga nyaman dimainkan di desktop maupun ponsel.',
      'Selain Solitaire, kategori Kartu juga dapat menampilkan judul kartu dari katalog HTML5 bila tersedia di feed. Setiap halaman permainan menjelaskan ringkasan, kontrol dasar, dan tips yang relevan agar pemain baru cepat memahami alur permainannya. Tidak ada aturan rumit yang diada-adakan: deskripsi ditulis berdasarkan mekanik yang benar-benar ada di dalam game.',
      'Agar permainan kartu terasa lebih menyenangkan, biasakan membuka kartu tertutup di kolom tableau lebih dahulu, simpan pilihan langkah cadangan, dan manfaatkan tombol undo ketika langkah terasa buntu. Untuk variasi yang lebih santai atau menantang logika, jelajahi kategori lain melalui tautan navigasi di bawah halaman ini.',
      'Kategori Kartu sangat cocok untuk pemain yang ingin bersantai tanpa kehilangan unsur tantangan. Solitaire Klondike memberi kebebasan mengambil keputusan dalam tempo sendiri, sementara pilihan Draw 3 menambah kesulitan bagi yang sudah terbiasa dengan Draw 1. Semua fitur seperti hint, undo, auto-finish, dan pencatatan skor dirancang agar pemain baru tetap nyaman belajar aturan tanpa perlu membaca panduan panjang di luar halaman. Jika Anda menyukai permainan berpikir, lanjutkan ke kategori Puzzle atau balik ke beranda untuk melihat game lain. Permainan kartu di browser ini juga nyaman dimainkan dalam posisi duduk santai tanpa perlu memasang aplikasi apa pun.',
    ],
    localIds: ['local-solitaire'],
    matchPatterns: [/card/i, /kartu/i, /solitaire/i, /poker/i, /klondike/i],
  },
  {
    slug: 'balap',
    name: 'Balap',
    title: 'Game Balap Online Gratis di Browser — Gimboot',
    metaDescription:
      'Main game balap dan menyetir online gratis di Gimboot. Kendarai mobil, hindari rintangan, dan kejar skor terbaik langsung di browser tanpa install.',
    h1: 'Game Balap Online Gratis Tanpa Install',
    answerFirst:
      'Kategori Balap menghadirkan game menyetir dan balap gratis yang bisa dimainkan langsung di browser. Kendalikan kendaraan, ambil tikungan dengan tepat, hindari rintangan di lintasan, dan kejar skor atau waktu terbaik tanpa perlu memasang aplikasi. Kontrol keyboard dan sentuhan layar tersedia untuk kenyamanan bermain.',
    editorial: [
      'Game balap di Gimboot dirancang untuk sesi cepat yang memadukan kecepatan, ketepatan kontrol, dan kewaspadaan terhadap rintangan. Anda tidak memerlukan setir khusus atau aplikasi tambahan: cukup buka halaman game di browser, pahami tombol yang tertera, lalu mulai berkendara. Sebagian permainan memakai kontrol keyboard, sementara judul lain mendukung sentuhan layar untuk berpindah lajur.',
      'Salah satu game lokal yang dapat ditemukan adalah Mobil MBG, permainan menyetir bertema pengantaran makanan. Anda mengemudikan van di jalan tiga lajur, mengumpulkan kotak makanan, dan menghindari mobil lain serta tumpahan oli. Mobil MBG memiliki tiga nyawa dan tingkat kesulitan yang meningkat seiring skor, sehingga pengendalian lajur menjadi keterampilan utama. Halaman game menyediakan penjelasan kontrol panah, A-D, atau sentuhan, serta tips agar tidak mudah kehilangan nyawa.',
      'Kategori Balap juga menghimpun judul balap, racing, dan driving dari katalog HTML5. Variasinya cukup beragam, mulai dari balapan lintasan, menghindari lalu lintas, hingga permainan menyetir santai. Setiap halaman memiliki ringkasan dan panduan singkat, sehingga Anda bisa menilai apakah tempo permainan cocok sebelum mulai bermain. Semua tautan mengarah ke halaman game kanonis yang stabil dan mudah dibagikan.',
      'Tips untuk pemain balap: mulai dengan kecepatan yang nyaman, hafalkan pola rintangan, dan jangan melakukan gerakan berlebihan saat berpindah lajur. Setelah ritme terasa stabil, tingkatkan kecepatan atau kejar skor lebih tinggi. Jika ingin mencoba genre lain, gunakan tautan kategori Arcade, Puzzle, atau Kartu di bagian navigasi kategori.',
      'Mobil MBG menunjukkan bahwa game berkendara tidak selalu harus berupa balapan melawan lawan; kadang tantangannya justru datang dari keputusan mengambil risiko kecil demi bonus. Dengan tiga nyawa, pemain punya kesempatan belajar dari tabrakan tanpa langsung frustrasi. Selain itu, game balap dari feed HTML5 menambah variasi kontrol dan tujuan, sehingga kategori ini tetap menarik untuk dikunjungi berulang kali. Selalu periksa petunjuk kontrol di halaman game karena setiap judul dapat memakai tombol yang sedikit berbeda. Dengan memahami satu permainan terlebih dahulu, Anda akan lebih cepat menikmati judul balap lainnya di kategori ini.',
    ],
    localIds: ['local-mobil-mbg'],
    matchPatterns: [/racing/i, /driving/i, /race/i, /moto/i, /car/i, /truck/i, /bike/i, /balap/i],
  },
  {
    slug: 'multiplayer',
    name: 'Multiplayer',
    title: 'Game Multiplayer Online Gratis di Browser — Gimboot',
    metaDescription:
      'Temukan game multiplayer, battle, dan MOBA gratis di Gimboot. Pilih hero, masuk arena, dan mainkan langsung di browser tanpa install atau daftar akun.',
    h1: 'Game Multiplayer dan Battle Online Gratis',
    answerFirst:
      'Kategori Multiplayer menghimpun game pertarungan, battle, MOBA, dan olahraga kompetitif yang bisa dimainkan gratis di browser. Pilih karakter atau tim, kuasai medan, dan hadapi tantangan bersama lawan maupun gelombang musuh tanpa install aplikasi. Mulai dari MOBA 3D lokal hingga game battle ringan yang bisa langsung dimuat.',
    editorial: [
      'Game multiplayer dan kompetitif menuntut lebih dari sekadar refleks: pemain perlu membaca situasi, memilih posisi, dan memahami kemampuan yang dimiliki. Di Gimboot, kategori Multiplayer menjadi pintu masuk untuk judul-judul yang memiliki unsur pertarungan, battle, MOBA, atau kompetisi olahraga. Semua dapat diakses langsung dari browser, sehingga Anda bisa mencoba gaya permainan berbeda tanpa mengunduh klien besar.',
      'Judul lokal unggulan di kategori ini adalah Moba DOTA, game MOBA tiga dimensi yang menempatkan Anda mengendalikan hero di medan pertempuran. Tersedia beberapa karakter dengan kemampuan berbeda, mulai dari Arcane Knight hingga Storm Warrior, dan pemain menggunakan WASD untuk bergerak serta mouse untuk menargetkan serangan. Pertandingan mencakup penguasaan menara, pertahanan inti, pertarungan melawan bos, dan pengelolaan emas. Halaman game menjelaskan kontrol serta tips memilih hero bagi pemain baru.',
      'Selain Moba DOTA, kategori Multiplayer juga dapat menampilkan game battle, tanks, sports, dan arena dari katalog HTML5. Sebagian game menekankan pertarungan cepat, sebagian lain menguji kerja sama tim atau ketepatan bidikan. Karena katalog diperbarui dari penyedia game, pilihan judul dapat berubah dari waktu ke waktu, tetapi tautan yang tampil selalu mengarah ke halaman permainan yang aktif.',
      'Agar cepat menikmati game multiplayer di browser, mulailah dengan memahami satu kemampuan utama, jaga posisi tetap aman, dan hindari maju sendirian tanpa persiapan. Untuk sesi yang lebih santai, Anda bisa berpindah ke kategori Arcade atau Puzzle lewat navigasi kategori di halaman ini.',
      'Moba DOTA menjadi contoh bahwa pengalaman MOBA tiga dimensi kini dapat dijangkau tanpa instalasi berat. Pemain dapat mencoba beberapa hero untuk menemukan gaya yang paling cocok, lalu mempelajari ritme gelombang musuh dan pengelolaan emas sebelum menghadapi bos. Kategori ini juga terbuka bagi yang mencari pertandingan singkat, dengan judul battle dan olahraga yang mudah dimulai kapan saja di browser. Pilih hero atau tim yang paling nyaman, pelajari satu kemampuan terlebih dahulu, lalu tingkatkan strategi seiring pengalaman bermain Anda. Nikmati setiap pertandingan sebagai kesempatan belajar posisi, timing, dan kerja sama tanpa perlu terburu-buru.',
    ],
    localIds: ['local-moba'],
    matchPatterns: [
      /multiplayer/i,
      /multi.?player/i,
      /2.?player/i,
      /moba/i,
      /battle/i,
      /pvp/i,
      /fighting/i,
      /arena/i,
      /sports/i,
      /soccer/i,
      /football/i,
      /basket/i,
      /billiard/i,
      /tanks/i,
    ],
  },
];

export const CATEGORY_BY_SLUG = Object.fromEntries(
  CATEGORIES.map((category) => [category.slug, category])
);

export const CATEGORY_SLUGS = CATEGORIES.map((category) => category.slug);

// ----------------------------------------------------------------------------
// First-party games — accurate controls, mechanics, tips, and visible FAQ.
// ----------------------------------------------------------------------------

export const LOCAL_GAME_CONTENT = {
  'local-kicau-mania': {
    title: 'Kicau Mania',
    categorySlug: 'arcade',
    datePublished: '2026-08-03',
    answerFirst:
      'Kicau Mania adalah game arcade santai tentang menerbangkan burung kicau melewati rintangan bambu. Ketuk layar atau tekan Spasi untuk mengepak, jaga ketinggian, dan lewati celah bambu sebanyak mungkin untuk mencetak skor tinggi di browser. Cocok untuk sesi singkat di ponsel maupun desktop.',
    description:
      'Kicau Mania mengadaptasi mekanik terbang klasik menjadi permainan ringan bertema burung kicau Indonesia. Burung bergerak terus ke kanan sementara Anda mengatur ketinggian dengan ketukan atau tombol Spasi. Setiap rintangan berupa batang bambu memiliki celah sempit yang harus dilewati; menyentuh bambu atau tanah akan mengakhiri permainan. Setiap celah yang berhasil dilewati menambah satu poin, dan kecepatan permainan terasa makin menantang ketika skor bertambah. Selain suara efek ketukan dan skor, tersedia tombol bisu yang menyimpan preferensi di localStorage, serta pengiriman skor ke halaman portal agar rekor pribadi dapat diperbarui. Tampilan vertikal membuatnya nyaman dimainkan di ponsel, tetapi tetap menyenangkan di desktop. Karena seluruh aset dan logika berjalan lokal di browser, tidak ada unduhan, akun, atau instalasi yang diperlukan.',
    controls:
      'Ketuk layar atau klik area permainan, atau tekan tombol Spasi untuk mengepakkan sayap. Gunakan tombol suara di dalam game untuk membisukan efek audio.',
    tips: [
      'Beri ketukan pendek dan berirama, jangan menahan tombol terlalu lama.',
      'Arahkan pandangan ke celah bambu berikutnya, bukan hanya ke posisi burung.',
      'Biasakan tinggi burung sedikit di atas tengah layar agar mudah menyesuaikan saat celah turun.',
    ],
    faq: [
      {
        question: 'Bagaimana cara mengendalikan burung di Kicau Mania?',
        answer:
          'Ketuk atau klik layar, atau tekan tombol Spasi. Setiap ketukan memberi dorongan ke atas, lalu gravitasi menarik burung kembali turun.',
      },
      {
        question: 'Apakah Kicau Mania bisa dimainkan tanpa internet?',
        answer:
          'Setelah halaman game dimuat, seluruh permainan berjalan di browser Anda. Namun membuka halaman dari Gimboot tetap memerlukan koneksi internet.',
      },
      {
        question: 'Apakah skor Kicau Mania tersimpan?',
        answer:
          'Rekor terbaik disimpan di perangkat Anda dan skor juga dikirim ke portal agar rekor di halaman katalog dapat diperbarui.',
      },
      {
        question: 'Apakah ada iklan di dalam Kicau Mania?',
        answer:
          'Tidak. Kicau Mania adalah game lokal Gimboot yang tidak memuat skrip iklan pihak ketiga.',
      },
    ],
  },
  'local-ayo-kopdes': {
    title: 'Ayo ke Kopdes',
    categorySlug: 'arcade',
    datePublished: '2026-08-25',
    answerFirst:
      'Ayo ke Kopdes adalah endless runner bertema perjalanan ke minimarket desa. Lompati batu dan parit, waspadai gagak yang terbang lebih cepat setelah skor 60, lalu kumpulkan skor sebanyak mungkin dengan keyboard atau sentuhan layar. Game lokal ini mudah dipelajari dan cocok untuk semua usia.',
    description:
      'Ayo ke Kopdes membawa semangat lari tanpa henti ke suasana jalan desa menuju koperasi desa. Anda mengendalikan pembeli yang membawa keranjang dan terus berlari melewati rintangan yang datang dari kanan. Ada tiga jenis halangan: batu besar yang harus dilompati, parit yang menelan jika mendarat terlalu dalam, dan gagak yang terbang lebih cepat ke arah pemain. Gagak mulai muncul setelah skor mencapai angka 60, sehingga tantangan meningkat secara bertahap. Laju permainan juga bertambah pelan seiring jarak tempuh, menuntut waktu lompatan yang makin presisi. Kontrolnya sederhana melalui Spasi, panah atas, atau ketukan layar, dengan tombol mulai ulang yang sama. Skor ditampilkan di layar dan rekor terbaik disimpan di perangkat, lalu diteruskan ke portal. Semua berjalan di browser tanpa instal, cocok untuk permainan singkat di sela waktu luang.',
    controls:
      'Tekan Spasi atau tombol panah atas untuk melompat; di layar sentuh, ketuk permainan untuk melompat. Tekan atau ketuk lagi untuk memulai ulang setelah game over.',
    tips: [
      'Lompat lebih awal untuk parit karena pendaratan terlalu dalam langsung mengakhiri permainan.',
      'Setelah skor melewati 60, perhatikan gagak yang melintas lebih cepat di antara batu dan parit.',
      'Jaga ritme lompatan tetap tenang; lompatan beruntun tanpa jeda membuat posisi mendarat sulit dikendalikan.',
    ],
    faq: [
      {
        question: 'Apa kontrol untuk melompat di Ayo ke Kopdes?',
        answer:
          'Gunakan tombol Spasi, panah atas, atau ketuk layar saat bermain di ponsel. Tekan tombol yang sama untuk memulai atau mengulang.',
      },
      {
        question: 'Kapan gagak muncul di Ayo ke Kopdes?',
        answer:
          'Gagak mulai menjadi rintangan setelah skor mencapai 60. Burung ini terbang lebih cepat daripada rintangan darat sehingga perlu perhatian ekstra.',
      },
      {
        question: 'Bagaimana cara mencetak skor tinggi di Ayo ke Kopdes?',
        answer:
          'Lompati parit sedikit lebih awal, jangan panik saat kecepatan bertambah, dan fokus pada satu rintangan terdekat sebelum melihat yang berikutnya.',
      },
      {
        question: 'Apakah Ayo ke Kopdes gratis dan tanpa iklan?',
        answer:
          'Ya, game lokal ini gratis dimainkan di browser Gimboot dan tidak memuat skrip iklan pihak ketiga.',
      },
    ],
  },
  'local-mobil-mbg': {
    title: 'Mobil MBG',
    categorySlug: 'balap',
    datePublished: '2026-08-26',
    answerFirst:
      'Mobil MBG adalah game menyetir santai bertema pengantaran makanan. Kemudikan van di tiga lajur, kumpulkan kotak makanan, hindari mobil dan genangan oli, lalu jaga tiga nyawa Anda selama mungkin dengan keyboard atau sentuhan layar. Kontrolnya sederhana dan langsung terasa di ponsel maupun desktop.',
    description:
      'Mobil MBG mengajak Anda mengemudikan van pengantaran MBG di jalan raya tiga lajur. Tugas utama Anda adalah berpindah lajur untuk mengambil kotak makanan yang muncul di jalan sekaligus menghindari lalu lintas dan genangan oli. Setiap tabrakan mengurangi satu dari tiga nyawa; setelah nyawa habis, permainan berakhir dan skor akhir dapat dibagikan. Mobil agresif mulai muncul setelah skor mencapai ambang tertentu, sehingga kepadatan rintangan terasa meningkat. Skor bertambah dari jarak tempuh dan bonus kotak makanan, sementara kecepatan kendaraan berangsur naik. Kontrolnya dapat dimainkan dengan panah kiri-kanan, tombol A dan D, atau ketuk sisi layar; Spasi atau ketukan layar memulai permainan. Efek suara chiptune dan getaran singkat saat tertabrak menambah umpan balik, dan rekor terbaik tersimpan di perangkat. Game berjalan lancar di ponsel maupun desktop tanpa instalasi.',
    controls:
      'Gunakan tombol panah kiri dan kanan atau A/D untuk berpindah lajur. Di ponsel, ketuk sisi kiri atau kanan layar. Tekan Spasi atau ketuk layar untuk mulai dan mengulang.',
    tips: [
      'Lihat dua lajur ke depan sebelum memilih posisi agar kotak makanan tidak memancing Anda menabrak mobil.',
      'Genangan oli memiliki area tabrakan yang lebih longgar, tetapi tetap sebaiknya dihindari saat kecepatan tinggi.',
      'Saat mobil agresif muncul, prioritaskan lajur yang kosong daripada mengejar bonus kecil.',
    ],
    faq: [
      {
        question: 'Bagaimana cara berpindah lajur di Mobil MBG?',
        answer:
          'Tekan panah kiri atau kanan, gunakan tombol A dan D, atau ketuk sisi kiri dan kanan layar pada perangkat sentuh.',
      },
      {
        question: 'Berapa nyawa yang dimiliki pemain di Mobil MBG?',
        answer:
          'Pemain memiliki tiga nyawa. Setiap tabrakan dengan mobil atau oli mengurangi satu nyawa, dan permainan berakhir saat nyawa habis.',
      },
      {
        question: 'Apa yang menambah skor di Mobil MBG?',
        answer:
          'Skor bertambah dari jarak yang ditempuh dan bonus saat berhasil mengumpulkan kotak makanan.',
      },
      {
        question: 'Apakah Mobil MBG bisa dimainkan di ponsel?',
        answer:
          'Bisa. Arahkan perangkat dalam posisi tegak dan ketuk sisi layar untuk mengemudi; game menyesuaikan ukuran kanvas dengan layar.',
      },
    ],
  },
  'local-kejar-koruptor': {
    title: 'Kejar Koruptor',
    categorySlug: 'arcade',
    datePublished: '2026-08-27',
    answerFirst:
      'Kejar Koruptor adalah endless runner pseudo-3D bertema kaburnya seorang koruptor dari kejaran KPK. Berpindah lajur, lompati polisi dan dokumen bukti, kumpulkan kantong uang, dan kejar skor tertinggi dengan keyboard atau sentuhan layar. Temponya cepat, tetapi kontrolnya tetap mudah dipahami pemain baru.',
    description:
      'Kejar Koruptor menghadirkan pandangan jalan pseudo-tiga dimensi yang membuat rintangan terasa mendekat dari kejauhan. Anda memerankan sosok koruptor yang melarikan diri dari kejaran KPK di jalan raya tiga lajur. Ada dua aksi utama: berpindah lajur untuk menghindari polisi, garis polisi, dan tumpukan dokumen bukti, serta melompat untuk melewati rintangan rendah. Kantong uang yang melayang di jalan dapat diambil untuk menambah skor, sedangkan setiap tabrakan langsung mengakhiri permainan. Polisi mobil dapat bergeser perlahan antar-lajur sehingga Anda perlu membaca gerakannya. Kecepatan berjalan meningkat seiring jarak, menuntut keputusan cepat namun terkendali. Kontrol keyboard mencakup panah kiri-kanan atau A/D untuk pindah lajur serta Spasi, panah atas, atau W untuk melompat. Di perangkat sentuh tersedia ketukan sisi layar, geser ke atas, dan tombol lompat layar. Skor dikirim ke portal dan rekor pribadi disimpan di perangkat.',
    controls:
      'Tekan panah kiri/kanan atau A/D untuk berpindah lajur, dan Spasi, panah atas, atau W untuk melompat. Di layar sentuh, ketuk sisi kiri/kanan untuk pindah lajur, geser ke atas atau tekan tombol lompat untuk melompat.',
    tips: [
      'Jangan melompati semua rintangan; polisi dan garis polisi cukup dihindari dengan pindah lajur.',
      'Saat ingin mengambil kantong uang, pastikan lajur tujuan tidak sedang didatangi mobil polisi.',
      'Gunakan lompatan hanya ketika rintangan berada dekat dan sulit dihindari dengan perpindahan lajur.',
    ],
    faq: [
      {
        question: 'Bagaimana cara bermain Kejar Koruptor?',
        answer:
          'Hindari polisi, garis polisi, dan dokumen bukti dengan berpindah lajur atau melompat. Ambil kantong uang untuk menambah skor dan hindari tabrakan.',
      },
      {
        question: 'Apa saja kontrol Kejar Koruptor?',
        answer:
          'Di keyboard gunakan panah/A-D dan Spasi/W untuk melompat. Di layar sentuh, ketuk sisi kiri atau kanan, geser ke atas, atau tekan tombol lompat.',
      },
      {
        question: 'Apakah Kejar Koruptor punya akhir permainan?',
        answer:
          'Permainan berjalan tanpa henti sampai Anda menabrak rintangan. Setelah itu skor akhir ditampilkan dan Anda bisa langsung mengulang.',
      },
      {
        question: 'Apakah Kejar Koruptor memuat iklan?',
        answer:
          'Tidak. Sebagai game lokal Gimboot, Kejar Koruptor tidak memasang skrip iklan pihak ketiga.',
      },
    ],
  },
  'local-solitaire': {
    title: 'Solitaire',
    categorySlug: 'kartu',
    datePublished: '2026-10-14',
    answerFirst:
      'Solitaire di Gimboot adalah permainan kartu Klondike klasik yang bisa dimainkan langsung di browser. Pilih Draw 1 atau Draw 3, seret kartu antar-tumpukan, gunakan hint atau undo, dan selesaikan permainan dengan skor serta waktu terbaik Anda. Tidak perlu akun atau instal, cukup buka halaman dan mulai menyusun kartu.',
    description:
      'Solitaire menghadirkan aturan Klondike standar dengan tumpukan stock, waste, empat foundation, dan tujuh kolom tableau. Anda dapat memilih mode Draw 1 atau Draw 3 sebelum atau selama bermain; mode Draw 3 menantang perencanaan karena tiga kartu dibuka sekaligus. Kartu dapat dipindahkan dengan klik, ketuk, atau seret ke tujuan yang sah, dan kartu tertutup akan terbuka otomatis ketika kartu di atasnya dipindahkan. Skor bertambah saat memindahkan kartu ke foundation atau membuka kartu baru, sedangkan memindahkan kartu dari foundation kembali ke tableau mengurangi skor. Tersedia tombol undo untuk membatalkan langkah, hint untuk menyorot langkah yang mungkin, auto-finish ketika sisa kartu sudah aman, dan efek suara yang dapat diatur. Papan menampilkan skor, jumlah langkah, serta waktu bermain; rekor tertinggi disimpan di localStorage perangkat. Karena seluruh logika kartu berjalan di browser, permainan tetap ringan tanpa instal dan nyaman dimainkan di desktop maupun ponsel.',
    controls:
      'Klik, ketuk, atau seret kartu untuk memindahkannya. Gunakan tombol Draw 1/Draw 3 untuk memilih mode, tombol Undo atau Ctrl+Z untuk membatalkan langkah, tombol Hint atau H untuk petunjuk, dan Auto untuk menyelesaikan sisa kartu.',
    tips: [
      'Buka kartu tertutup di tableau sedini mungkin karena setiap kartu terbuka menambah pilihan langkah.',
      'Prioritaskan memindahkan Ace dan kartu rendah ke foundation agar tumpukan tableau lebih longgar.',
      'Simpan langkah cadangan; gunakan Hint ketika ragu dan Undo untuk mencoba urutan alternatif.',
    ],
    faq: [
      {
        question: 'Apakah Solitaire di Gimboot mendukung Draw 1 dan Draw 3?',
        answer:
          'Ya. Anda dapat memilih mode Draw 1 atau Draw 3 melalui tombol pengaturan yang tersedia di bagian atas permainan.',
      },
      {
        question: 'Bagaimana cara membatalkan langkah di Solitaire?',
        answer:
          'Tekan tombol Undo di layar atau gunakan pintasan Ctrl+Z. Setiap langkah yang dibatalkan mengembalikan skor dan posisi kartu sebelumnya.',
      },
      {
        question: 'Apakah rekor Solitaire tersimpan?',
        answer:
          'Skor terbaik disimpan di localStorage perangkat sehingga tetap tersedia saat Anda membuka kembali halaman game di browser yang sama.',
      },
      {
        question: 'Apakah Solitaire bisa dimainkan di ponsel?',
        answer:
          'Bisa. Kartu dapat dipindahkan dengan ketukan atau seretan pada layar sentuh, dan papan menyesuaikan ukuran tampilan.',
      },
    ],
  },
  'local-moba': {
    title: 'Moba DOTA',
    categorySlug: 'multiplayer',
    datePublished: '2026-10-17',
    answerFirst:
      'Moba DOTA adalah game MOBA 3D yang dimainkan langsung di browser. Pilih hero, bergerak dengan WASD dan mouse, gunakan kemampuan unik, hancurkan menara, lindungi inti, dan kumpulkan emas untuk memenangkan pertempuran. Grafis tiga dimensi dan pertarungan bergelombang membuatnya terasa berbeda dari game arcade biasa.',
    description:
      'Moba DOTA menghadirkan pertempuran MOBA tiga dimensi yang dapat diakses tanpa unduhan. Pemain memilih satu dari beberapa hero dengan gaya kemampuan berbeda: Arcane Knight dengan serangan dan perisai, Shadow Huntress yang mengandalkan ketangkasan, Ember Mage dengan serangan area, Nature Guardian untuk pertahanan, dan Storm Warrior untuk tekanan cepat. Hero dapat bergerak menggunakan kombinasi tombol WASD dan mouse, sementara kemampuan seperti Arcane Strike, Shield Wall, Ground Slam, Meteor Prison, Dash, Poison Arrow, dan Flame Wave memiliki efek yang berbeda dalam pertempuran. Tujuan utama adalah menguasai medan, menghancurkan menara lawan, melindungi inti, bertarung melawan gelombang musuh hingga bos, dan mengumpulkan emas untuk memperkuat hero. Sistem level dan respawn membuat setiap kesalahan tetap memberi kesempatan untuk bangkit kembali. Karena grafis 3D dan seluruh permainan berjalan di browser, tidak ada aplikasi atau berkas instalasi yang perlu diunduh; cukup buka halaman ini dan mulai bermain di desktop.',
    controls:
      'Gunakan tombol WASD untuk bergerak, mouse untuk mengarahkan bidikan atau target, dan tombol kemampuan di layar untuk mengaktifkan skill hero. Klik tombol Main Sekarang untuk memuat permainan.',
    tips: [
      'Kenali satu hero terlebih dahulu dan pahami jarak jangkauan kemampuannya sebelum terjun ke pertarungan besar.',
      'Jangan maju terlalu dalam sendirian; manfaatkan menara dan posisi aman saat menunggu kemampuan siap.',
      'Kumpulkan emas dari musuh dan sasaran sekitar, lalu naikkan level sebelum menghadapi bos atau inferno.',
    ],
    faq: [
      {
        question: 'Hero apa saja yang tersedia di Moba DOTA?',
        answer:
          'Tersedia beberapa pilihan seperti Arcane Knight, Shadow Huntress, Ember Mage, Nature Guardian, dan Storm Warrior dengan kemampuan yang berbeda-beda.',
      },
      {
        question: 'Bagaimana cara mengendalikan hero di Moba DOTA?',
        answer:
          'Gunakan tombol WASD untuk bergerak, mouse untuk mengarahkan serangan atau target, dan tombol kemampuan di antarmuka untuk mengaktifkan skill.',
      },
      {
        question: 'Apakah Moba DOTA bisa dimainkan di ponsel?',
        answer:
          'Moba DOTA dirancang untuk kontrol keyboard dan mouse, sehingga pengalaman terbaik didapatkan saat dimainkan di desktop.',
      },
      {
        question: 'Apakah Moba DOTA merupakan game lokal tanpa iklan?',
        answer:
          'Ya. Moba DOTA adalah salah satu dari tujuh game lokal Gimboot yang tidak memuat skrip iklan pihak ketiga.',
      },
    ],
  },
  'local-pawzle-maze': {
    title: 'Pawzle Maze',
    categorySlug: 'puzzle',
    datePublished: '2026-11-16',
    answerFirst:
      'Pawzle Maze adalah game labirin santai di mana Miko si kucing mencari ikan di jalur tunggal. Mainkan lima tingkat kesulitan dari 7 × 7 hingga 34 × 34 dengan tombol panah, WASD, sentuhan, atau geser layar, lalu simpan waktu terbaik. Setiap tingkat membuat susunan labirin baru yang menantang ketelitian.',
    description:
      'Pawzle Maze menempatkan Miko si kucing di dalam labirin sempurna yang dirancang memiliki tepat satu jalur dari titik mulai menuju ikan. Tidak ada jalan pintas atau lingkaran: setiap jalan buntu harus ditelusuri kembali sampai menemukan percabangan yang benar. Permainan menyediakan lima tingkat kesulitan, yaitu Easy (7 × 7), Medium (14 × 14), Hard (18 × 18), Very Hard (24 × 24), dan Nightmare (34 × 34). Setiap tingkat memakai susunan labirin baru yang dibuat secara acak, dan pilihan tingkat kesulitan dapat diubah melalui menu. Waktu serta jumlah langkah dicatat, dengan waktu terbaik per tingkat disimpan di localStorage. Kontrolnya fleksibel: gunakan tombol panah, WASD, tombol arah di layar, sentuh dan geser Miko mengikuti lorong, atau ketuk tujuan di jalur yang sudah diketahui. Musik latar dapat dinyalakan atau dimatikan dan preferensinya juga disimpan di perangkat. Game berjalan sepenuhnya di browser tanpa instal, hemat ukuran, dan nyaman dimainkan di ponsel maupun desktop.',
    controls:
      'Gunakan tombol panah atau WASD untuk menggerakkan Miko. Di layar sentuh, sentuh lalu geser Miko mengikuti lorong atau gunakan tombol arah. Gunakan menu untuk mengganti tingkat kesulitan, membuat labirin baru, dan mengatur musik.',
    tips: [
      'Telusuri lorong dengan tenang dan catat percabangan yang sudah dicoba agar tidak berputar di jalan buntu yang sama.',
      'Pada tingkat sulit, perbesar pandangan ke seluruh labirin untuk melihat arah umum sebelum bergerak cepat.',
      'Biasakan memakai tombol arah atau geser pendek saat berbelok di petak sempit agar Miko tidak melewati celah.',
    ],
    faq: [
      {
        question: 'Berapa tingkat kesulitan di Pawzle Maze?',
        answer:
          'Ada lima tingkat kesulitan: Easy 7 × 7, Medium 14 × 14, Hard 18 × 18, Very Hard 24 × 24, dan Nightmare 34 × 34. Setiap level membuat susunan labirin baru.',
      },
      {
        question: 'Bagaimana cara menggerakkan Miko di Pawzle Maze?',
        answer:
          'Gunakan tombol panah, WASD, tombol arah layar, atau sentuh lalu geser Miko di layar sentuh. Anda juga bisa mengikuti lorong yang ditelusuri.',
      },
      {
        question: 'Apakah waktu terbaik Pawzle Maze tersimpan?',
        answer:
          'Ya. Waktu terbaik tiap tingkat kesulitan disimpan di localStorage perangkat dengan kunci pawzle-best-times.',
      },
      {
        question: 'Apakah musik Pawzle Maze bisa dimatikan?',
        answer:
          'Bisa. Gunakan tombol musik di dalam game atau menu; preferensi disimpan di perangkat melalui localStorage.',
      },
    ],
  },
};

// ----------------------------------------------------------------------------
// Syndicated-game overrides — original Indonesian summaries for priority
// titles discovered from the live GamePix/GameMonetize feeds. Every summary is
// 50–100 words and written specifically for that title, never keyword-stuffed.
// ----------------------------------------------------------------------------

export const SYNDICATED_GAME_OVERRIDES = {
  'gp-737HCH': {
    title: 'Prism Match 3D',
    summary:
      'Prism Match 3D mengajak pemain menjelajahi semesta kubus tiga dimensi yang penuh warna. Putar setiap sisi untuk mencari pasangan prisma yang cocok, lalu selesaikan susunan bertingkat dengan ritme yang tenang. Tingkatnya dirancang untuk melatih logika sekaligus memberi suasana santai, sehingga cocok dimainkan sebentar-sebentar di browser. Karena tidak ada batas waktu yang menekan di banyak level, Anda bisa mengamati pola, mencoba strategi baru, dan menikmati setiap tahap tanpa tergesa-gesa.',
  },
  'gp-401685': {
    title: 'Drop Planets',
    summary:
      'Drop Planets adalah puzzle santai tentang menjatuhkan dan menyusun planet pada posisi yang tepat. Pemain perlu membaca ruang kosong, memperkirakan arah jatuh, dan memilih urutan langkah agar susunan tetap stabil. Mekaniknya mudah dipahami dalam beberapa detik, tetapi setiap level menawarkan kombinasi bentuk dan tujuan yang berbeda sehingga tetap menarik untuk dimainkan berulang. Cocok untuk pengisi waktu singkat di browser tanpa perlu instal aplikasi.',
  },
  'gp-AON121': {
    title: 'Ancient Armies vs Modern Weapons',
    summary:
      'Ancient Armies vs Modern Weapons mempertemukan pasukan era kuno dengan persenjataan modern dalam pertempuran taktis. Pemain mengatur formasi, memilih unit, dan menentukan kapan harus menyerang atau bertahan. Kontras antara teknologi lama dan baru membuat setiap pertandingan terasa unik dan menuntut penyesuaian strategi. Game battle ini dapat dimainkan langsung di browser dan cocok bagi pemain yang menyukai pertarungan berbasis keputusan.',
  },
  'gp-7DO9L8': {
    title: 'Combat Landing',
    summary:
      'Combat Landing adalah game bertema penerbangan tempur yang menantang ketepatan kendali saat mendarat dan bermanuver. Pemain mengatur ketinggian, kecepatan, serta posisi pesawat untuk melewati rintangan dan mencapai titik pendaratan dengan selamat. Setiap percobaan mendorong Anda memperbaiki timing dan keseimbangan kontrol. Tampilannya ringan dan langsung berjalan di browser, sehingga cocok dimainkan untuk sesi singkat yang menguji refleks dan konsentrasi.',
  },
  'gp-6312AO': {
    title: 'Trap the Convoy',
    summary:
      'Trap the Convoy menantang pemain menghentikan iring-iringan kendaraan dengan strategi yang cermat. Anda perlu menempatkan unit atau rintangan pada waktu dan jalur yang tepat agar konvoi tidak lolos. Setiap keputusan memengaruhi peluang berhasil, sehingga permainan menuntut perencanaan singkat namun tajam. Dengan kontrol sederhana dan sesi yang ringkas, game tanks ini praktis dimainkan di browser kapan saja untuk mengisi waktu luang.',
  },
  'gp-O1H119': {
    title: 'Nova Hop',
    summary:
      'Nova Hop adalah game hyper-casual tentang melompat dari satu titik ke titik berikutnya dengan ritme yang tepat. Pemain memperkirakan jarak, menahan atau melepas kontrol pada momen yang pas, lalu berusaha mencapai target sejauh mungkin. Mekanik satu tombol membuatnya mudah dipelajari, tetapi kecepatan dan variasi rintangan membuat skor tinggi tetap menantang. Cocok dimainkan sebentar di ponsel maupun desktop tanpa unduhan.',
  },
  'gp-A97NE0': {
    title: 'Billiards on Ice',
    summary:
      'Billiards on Ice memadukan permainan biliar dengan permukaan es yang licin. Pemain membidik bola, mengatur kekuatan pukulan, dan memanfaatkan pantulan untuk memasukkan bola ke lubang. Gesekan yang rendah membuat bola bergerak lebih jauh dan sulit berhenti, sehingga akurasi sudut menjadi kunci. Game olahraga ringan ini langsung dapat dimainkan di browser dan cocok untuk mengasah perhitungan serta kesabaran.',
  },
  'gp-EE5DCF': {
    title: 'Defend the Castle',
    summary:
      'Defend the Castle menempatkan Anda sebagai penjaga kerajaan yang harus menahan gelombang musuh. Kumpulkan emas dan kayu, bangun serta tingkatkan pertahanan, lalu tempatkan meriam dan pemanah pada posisi strategis. Setiap gelombang menuntut penyesuaian taktik agar benteng tetap kokoh melindungi raja. Game strategi ini mudah dipahami tetapi memberi ruang eksperimen bagi pemain yang suka mengatur pertahanan langsung di browser tanpa instal.',
  },
  'gp-J8L81M': {
    title: 'Jump Rally',
    summary:
      'Jump Rally adalah game balap santai yang menonjolkan lompatan dan kendali kendaraan di lintasan menantang. Pemain mengatur kecepatan, menjaga keseimbangan saat melayang, dan mendarat dengan tepat agar tidak kehilangan momentum. Setiap rintangan membutuhkan timing berbeda, sehingga mencoba ulang terasa menyenangkan. Dengan kontrol simpel dan sesi yang singkat, game racing ini cocok dimainkan langsung di browser untuk mengejar skor terbaik.',
  },
  'gp-T223SW': {
    title: 'Switch Tracks',
    summary:
      'Switch Tracks adalah game driving yang menguji ketangkasan berpindah jalur. Kendalikan kendaraan, ubah lintasan pada momen yang tepat, dan hindari tabrakan agar perjalanan tetap lancar. Keputusan cepat diperlukan karena setiap jalur memiliki ritme dan rintangan sendiri. Permainannya ringan, langsung dimuat di browser, dan cocok untuk sesi singkat bersama teman maupun main sendirian sambil mengejar jarak terjauh.',
  },
};

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------

export function getLocalGameContent(gameOrId) {
  const id =
    gameOrId && typeof gameOrId === 'object' ? gameOrId.id : gameOrId;
  return LOCAL_GAME_CONTENT[String(id ?? '')] || null;
}

export function getSyndicatedOverride(gameOrId) {
  const id =
    gameOrId && typeof gameOrId === 'object' ? gameOrId.id : gameOrId;
  return SYNDICATED_GAME_OVERRIDES[String(id ?? '')] || null;
}

/**
 * Returns category slugs this game belongs to, ordered with the primary
 * category first. Local games use explicit mappings; syndicated games are
 * matched by their feed category (and title as a light fallback).
 */
export function categorySlugsForGame(game) {
  const id = String(game?.id ?? '');
  const hasLocal = CATEGORIES.some((category) =>
    (category.localIds || []).includes(id)
  );
  if (hasLocal) {
    return CATEGORIES.filter((category) =>
      (category.localIds || []).includes(id)
    ).map((category) => category.slug);
  }

  const categoryText = `${game?.category ?? ''} ${game?.title ?? ''}`;
  const matches = CATEGORIES.filter((category) => {
    if (category.slug === 'game-indonesia') return false;
    return (category.matchPatterns || []).some((pattern) =>
      pattern.test(categoryText)
    );
  }).map((category) => category.slug);

  return matches.length > 0 ? matches : ['arcade'];
}

export function primaryCategorySlugForGame(game) {
  return categorySlugsForGame(game)[0] || 'arcade';
}

/** All games belonging to a category (local first, then feed matches). */
export function gamesForCategory(slug, games = []) {
  const category = CATEGORY_BY_SLUG[slug];
  if (!category) return [];
  const localIdSet = new Set(category.localIds || []);
  const result = [];
  const seen = new Set();

  for (const game of games) {
    const id = String(game?.id ?? '');
    if (!id || seen.has(id)) continue;
    let include = localIdSet.has(id);
    if (!include && slug !== 'game-indonesia') {
      const text = `${game?.category ?? ''} ${game?.title ?? ''}`;
      include = (category.matchPatterns || []).some((pattern) =>
        pattern.test(text)
      );
    }
    if (include) {
      seen.add(id);
      result.push(game);
    }
  }
  return result;
}

/**
 * Structured SEO copy for any game page. First-party games use the exact
 * reviewed content above; priority syndicated games use their original summary;
 * everything else gets a clean Indonesian fallback assembled by the renderer
 * from the feed description and category profile.
 */
export function getGameSeoContent(game) {
  const local = getLocalGameContent(game);
  if (local) {
    return {
      source: 'local',
      answerFirst: local.answerFirst,
      description: local.description,
      controls: local.controls,
      tips: local.tips,
      faq: local.faq,
      datePublished: local.datePublished,
      categorySlug: local.categorySlug,
    };
  }

  const override = getSyndicatedOverride(game);
  if (override) {
    return {
      source: 'override',
      answerFirst: override.summary,
      description: override.summary,
      controls: '',
      tips: [],
      faq: [],
      datePublished: DEFAULT_FEED_DATE_PUBLISHED,
      categorySlug: primaryCategorySlugForGame(game),
    };
  }

  return {
    source: 'fallback',
    answerFirst: '',
    description: '',
    controls: '',
    tips: [],
    faq: [],
    datePublished: DEFAULT_FEED_DATE_PUBLISHED,
    categorySlug: primaryCategorySlugForGame(game),
  };
}
