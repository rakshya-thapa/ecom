-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3306
-- Generation Time: Dec 18, 2026 at 12:04 PM
-- Server version: 9.1.0
-- PHP Version: 8.3.14

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `hamroposhak`
--

-- --------------------------------------------------------

--
-- Table structure for table `cart`
--

DROP TABLE IF EXISTS `cart`;
CREATE TABLE IF NOT EXISTS `cart` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` int UNSIGNED NOT NULL,
  `product_id` int UNSIGNED NOT NULL,
  `quantity` int UNSIGNED NOT NULL DEFAULT '1',
  `added_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cart_user_product` (`user_id`,`product_id`),
  KEY `idx_cart_product` (`product_id`)
) ;

-- --------------------------------------------------------

--
-- Table structure for table `categories`
--

DROP TABLE IF EXISTS `categories`;
CREATE TABLE IF NOT EXISTS `categories` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `categories`
--

INSERT INTO `categories` (`id`, `name`) VALUES
(1, 'Dress'),
(2, 'Jewelry');

-- --------------------------------------------------------

--
-- Table structure for table `cultures`
--

DROP TABLE IF EXISTS `cultures`;
CREATE TABLE IF NOT EXISTS `cultures` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cultures_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `cultures`
--

INSERT INTO `cultures` (`id`, `name`, `description`) VALUES
(1, 'Newar', 'The Newar community of Kathmandu Valley is known for its rich festivals, art and traditional attire.'),
(2, 'Gurung', 'The Gurung community of the hills is known for its traditional velvet blouse and gold ornaments.'),
(3, 'Tharu', 'The Tharu community of the Terai is known for colourful clothing and silver jewelry.'),
(4, 'Rai', 'The Rai community of eastern Nepal has distinct traditional clothing and ornaments.'),
(5, 'Brahmin', 'The Brahmin community of Nepal is known for traditional attire such as the daura-suruwal for men and the sari, cholo and patuka for women, worn at religious ceremonies and festivals.'),
(6, 'Chhetri', 'The Chhetri community of Nepal is known for traditional attire such as the daura-suruwal and dhaka topi for men and the sari or gunyu-cholo for women, worn at weddings and festivals.');

-- --------------------------------------------------------

--
-- Table structure for table `occasions`
--

DROP TABLE IF EXISTS `occasions`;
CREATE TABLE IF NOT EXISTS `occasions` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_occasions_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `occasions`
--

INSERT INTO `occasions` (`id`, `name`) VALUES
(2, 'Festival'),
(3, 'Religious Ceremony'),
(1, 'Wedding');

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
CREATE TABLE IF NOT EXISTS `orders` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` int UNSIGNED NOT NULL,
  `total` decimal(10,2) NOT NULL,
  `status` enum('Pending','Confirmed','Shipped','Delivered','Cancelled') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Pending',
  `payment_method` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Cash on Delivery',
  `delivery_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `delivery_phone` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `delivery_address` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `delivery_notes` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_orders_user_created` (`user_id`,`created_at`),
  KEY `idx_orders_status` (`status`)
) ;

-- --------------------------------------------------------

--
-- Table structure for table `order_items`
--

DROP TABLE IF EXISTS `order_items`;
CREATE TABLE IF NOT EXISTS `order_items` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` int UNSIGNED NOT NULL,
  `product_id` int UNSIGNED NOT NULL,
  `product_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quantity` int UNSIGNED NOT NULL,
  `price` decimal(10,2) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_order_items_order_product` (`order_id`,`product_id`),
  KEY `idx_order_items_product` (`product_id`)
) ;

-- --------------------------------------------------------

--
-- Table structure for table `order_status_history`
--

DROP TABLE IF EXISTS `order_status_history`;
CREATE TABLE IF NOT EXISTS `order_status_history` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` int UNSIGNED NOT NULL,
  `status` enum('Pending','Confirmed','Shipped','Delivered','Cancelled') COLLATE utf8mb4_unicode_ci NOT NULL,
  `changed_by` int UNSIGNED DEFAULT NULL,
  `changed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_status_history_order` (`order_id`),
  KEY `fk_status_history_user` (`changed_by`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
CREATE TABLE IF NOT EXISTS `products` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `gender` enum('men','women','unisex') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'unisex',
  `description` text COLLATE utf8mb4_unicode_ci,
  `cultural_info` text COLLATE utf8mb4_unicode_ci,
  `price` decimal(10,2) NOT NULL,
  `stock` int UNSIGNED NOT NULL DEFAULT '0',
  `image` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `category_id` int UNSIGNED NOT NULL,
  `culture_id` int UNSIGNED NOT NULL,
  `status` enum('available','unavailable') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'available',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_products_category` (`category_id`),
  KEY `idx_products_culture` (`culture_id`),
  KEY `idx_products_status` (`status`)
) ;

--
-- Dumping data for table `products`
--

INSERT INTO `products` (`id`, `name`, `gender`, `description`, `cultural_info`, `price`, `stock`, `image`, `category_id`, `culture_id`, `status`, `created_at`, `updated_at`) VALUES
(1, 'Newari Haku Patasi', 'women', 'The Haku Patasi is a traditional Newar sari, known for its black body and contrasting red border. It is made from soft, comfortable fabric and is draped in the traditional Newar style, usually worn with a matching blouse (cholo) and a waist cloth (patuka). Its simple but striking design makes it suitable for weddings, festivals and other ceremonial occasions. It can be paired with traditional jewelry such as the Potey necklace, Tilhari and Newari earrings to complete the look.', '\"Haku\" means black and \"Patasi\" means sari in Newar. The Haku Patasi is one of the best-known traditional garments of the Newar community of the Kathmandu Valley. It is worn by Newar women during family ceremonies, festivals and other important occasions, and it is closely linked with Newar identity and heritage. The black and red colour combination is a recognisable feature of Newar traditional dress. It is often worn together with Newari ornaments such as Potey (glass bead necklace) and Tilhari (gold necklace).', 8500.00, 5, 'prod_d4b28880ef81f4d4.png', 1, 1, 'available', '2026-10-29 10:37:43', '2026-12-17 07:19:52'),
(3, 'Gurung Velvet Cholo Set', 'women', 'A traditional Gurung women outfit featuring a rich velvet blouse (cholo) worn with a wrapped cloth and a patuka waist cloth. The deep colours and soft velvet give it a graceful, formal look, making it a good choice for festivals and community celebrations. It is often completed with gold ornaments.', 'The Gurung community of the hills of Nepal is known for its distinctive clothing and its love of gold ornaments. The velvet blouse is a recognisable part of Gurung women traditional dress and is worn at festivals, weddings and cultural programs.', 9500.00, 4, 'prod_47a06fac6ab2c9ed.jpeg', 1, 2, 'available', '2026-10-29 10:37:43', '2026-12-17 07:21:38'),
(4, 'Tharu Traditional Dress', 'women', 'A colourful traditional outfit of the Tharu community, made up of a long skirt, a blouse and a decorated shawl. The bright colours and patterns make it eye-catching at festivals and cultural events. It looks best with traditional silver jewelry.', 'The Tharu are an indigenous community of the Terai region of Nepal, known for their rich culture, dances and festivals. Tharu women traditional clothing and heavy silver ornaments are an important part of their identity, especially during festivals such as Maghi.', 6500.00, 6, 'prod_34f232927a4e0aa4.jpeg', 1, 3, 'available', '2026-10-29 10:37:43', '2026-12-17 07:21:50'),
(5, 'Rai Traditional Dress', 'women', 'A traditional outfit of the Rai community, consisting of a wrapped cloth, a blouse and a patuka waist cloth. Its warm colours and simple layers make it suitable for weddings and cultural gatherings, and it goes well with gold earrings and beaded necklaces.', 'The Rai are an indigenous community of eastern Nepal with their own languages, rituals and traditional clothing. Traditional dress is worn during important life ceremonies and community festivals and reflects the identity of the Kirat people.', 7800.00, 4, 'prod_9170fd49c2bd0855.jpeg', 1, 4, 'available', '2026-10-29 10:37:43', '2026-12-17 07:21:27'),
(7, 'Chhetri Gunyu Cholo Set', 'women', 'A traditional Gunyu Cholo outfit with a wrapped lower cloth, a fitted blouse and a patuka waist cloth. The rich colours and classic style make it suitable for weddings and festive occasions, and it looks complete with gold necklaces and earrings.', 'The Chhetri are one of the largest communities in Nepal. Traditional clothing such as the Gunyu Cholo for women is worn during weddings, festivals and family ceremonies and is an important part of their cultural heritage.', 8000.00, 5, 'prod_d62a7835d5746855.jpeg', 1, 6, 'available', '2026-10-29 10:37:43', '2026-12-17 07:21:18'),
(8, 'Potey Necklace', 'women', 'A traditional necklace of small glass beads, usually in red or green, often with a decorative pendant. It is lightweight and easy to wear, and it matches traditional sarees and cholos for weddings and festivals.', 'Potey is a traditional beaded necklace worn by women in Nepal and is commonly associated with married women. It is a popular ornament among the Newar community and many other communities.', 250.00, 10, 'prod_a5ca38c2bc57c875.jpeg', 2, 5, 'available', '2026-10-29 10:37:43', '2026-12-17 11:33:33'),
(9, 'Dhungri Gold Earrings', 'women', 'Large traditional gold-coloured earrings in a classic round design. They add a bold, festive look to a traditional outfit and go well with velvet and silk blouses.', 'Large gold earrings are a traditional ornament worn by women of several hill communities of Nepal, including the Gurung and Rai communities, and are often worn at festivals and ceremonies.', 450.00, 7, 'prod_60bdb7f033853267.jpeg', 2, 2, 'available', '2026-10-29 10:37:43', '2026-12-17 11:34:31'),
(10, 'Tharu Silver Jewelry Set', 'women', 'A traditional silver-style jewelry set with a heavy necklace and matching ornaments, made to go with colourful Tharu clothing. It is a standout piece for festivals and cultural performances.', 'Silver ornaments are an important part of traditional Tharu women attire in the Terai region and are worn in large sets during festivals and cultural events.', 5500.00, 5, 'prod_58214518a76e1474.jpeg', 2, 3, 'available', '2026-10-29 10:37:43', '2026-12-17 07:19:34'),
(11, 'Tilhari Necklace', 'women', 'A traditional gold-coloured necklace made of small cylindrical beads strung together with a central ornament. It is an elegant piece for weddings and religious ceremonies and pairs beautifully with sarees.', 'Tilhari is a traditional gold necklace worn by married women in many Nepali communities, including Brahmin, Chhetri and Newar families, and is considered an auspicious ornament.', 850.00, 4, 'prod_686a123e40cf7a02.jpeg', 2, 5, 'available', '2026-10-29 10:37:43', '2026-12-17 11:35:18'),
(12, 'Daura Suruwal', 'men', 'A long, fitted, knee-length collared shirt (daura) worn over tight-fitting trousers (suruwal), with a cloth waist sash (patuka or kamarbandh) and a black Dhaka topi (cap).', 'The most widely recognized men\'s dress in Nepal, worn at festivals, weddings, and official occasions, and as a national symbol. The Dhaka topi is woven from Dhaka fabric, a cotton textile from the Terai region.', 5500.00, 6, 'prod_57ea4265cfc4eb30.jpeg', 1, 5, 'available', '2026-12-17 06:56:50', '2026-12-17 11:34:53'),
(13, 'Newari Men\'s Attire', 'men', 'The tapalan is a long, knee-length, double-breasted shirt. It is worn with suruwal, tight-fitting trousers that fit closely at the ankles. A waistcoat or coat is often added, along with a cotton waist cloth (patuka) and a black cap. The Bhadgaule topi, a black cap from the Bhaktapur (Bhadgaon) area, is essential for festivals.', 'The Newar are the original inhabitants of the Kathmandu Valley. Men wear this dress for the Nepal Sambat New Year parade and for wedding processions. The daura suruwal that is now Nepal\'s national men\'s dress is a modern adaptation of the tapalan.', 6500.00, 5, 'prod_4fb7c4bbf5a3f49d.jpeg', 1, 1, 'available', '2026-12-17 06:58:43', '2026-12-17 07:20:02'),
(14, 'Gurung Men\'s Attire', 'men', 'The bhoto is a blouse-style shirt tied across the front of the body. The jama is a kilt-like garment wrapped around the waist and tied with a belt, with a khukuri (traditional knife) slid into the belt. A white cloth (bhangra) is worn across the chest in an X shape. A Nepali topi usually completes the outfit. At Tamu Lhosar, men wear the bhangra with a kachhad, a short sarong.', 'The Gurung traditionally live in the Annapurna region of central Nepal, in districts such as Lamjung, Kaski, Syangja, and Gorkha. Tamu Lhosar is their New Year festival, when families dress in traditional clothing for parades and celebrations. The pachauri, a shawl, is the most consistent piece of traditional Gurung dress.', 4500.00, 7, 'prod_3101858fcd3392cd.jpeg', 1, 2, 'available', '2026-12-17 06:59:58', '2026-12-17 08:29:41'),
(15, 'Rai\'s Men Attire', 'men', 'The paga is a pointed, usually white or cream cap tied at the back with long strips. The taga is a long garment worn over other clothes. Other pieces include the sandokpa (an upper-body cloth), the sungrehba (a coat-like upper garment), and lapetta and pagappa (upper-body cloths). Many Limbu men also wear the Dhaka topi, and some wear daura suruwal.', 'The Limbu are one of Nepal\'s Kirati indigenous peoples. Men wear the taga in white during the mangsewa worship ritual, since white symbolizes purity. The Limbu of Sikkim, India, still wear traditional Limbu clothing. Some sources say the traditional dress was set aside under a national \"one dress\" policy.', 8000.00, 8, 'prod_c578125494908b53.jpeg', 1, 4, 'available', '2026-12-17 07:01:12', '2026-12-17 08:28:38'),
(16, 'Tharu Traditional Dress', 'men', 'The mardani is a light cotton dhoti, and the phad is a type of inner wear. Men also wear a daura with a white dhoti, and wealthier families add a sadhri, a waistcoat. For fieldwork, men wear a bamboo hat (shyamung) and often carry a sickle at the waist.', 'The Tharu live across the Terai plains and have many distinct groups, each with its own dress and customs. Their clothing reflects their agricultural lifestyle. Tharu men\'s dress is facing pressure from modernization, so the site could note that these traditions are being preserved.', 5500.00, 2, 'prod_3103c5af6fc23bc3.jpeg', 1, 3, 'available', '2026-12-17 07:03:56', '2026-12-17 11:33:50'),
(17, 'Chaubandi Cholo', 'women', 'A traditional wrap-front blouse with a stand collar, long sleeves, and tie strings with tassels at the side. It is available in rich colours  with a woven pattern and silver embroidered borders on the collar, front edge and sleeves. It can be worn with a sari, gunyu or skirt, and suits weddings, festivals and religious ceremonies.', 'The name Chaubandi comes from \"chau\" (four) and \"bandi\" (ties), referring to the strings that fasten the blouse. The Chaubandi Choli is a traditional garment worn by women in many hill communities of Nepal, and it is often worn with a patuka waist cloth for weddings, festivals and religious occasions. Embroidery and tassels reflect the craftsmanship of Nepali tailors and embroiderers.', 1500.00, 4, 'prod_fba8a15af6829458.jpeg', 1, 5, 'available', '2026-12-17 07:48:34', '2026-12-17 07:48:34'),
(18, 'Kalli (SIlver plated ANklets)', 'women', 'Kalli are traditional thick silver anklets with a textured surface and decorative rounded and pointed ends. They are worn in pairs around the ankles and give a graceful look with a sari or other traditional outfit. They suit weddings, festivals and cultural events.', 'Kalli are silver anklets worn by Newa women and by many other communities of Nepal. Among the Newa, kalli are made in several styles, such as the thick sinhakhwa kalli with a carved lion face. They are worn at festivals, weddings and religious ceremonies, and silver anklets are also traditionally given to babies, because of a belief that silver keeps evil spirits away.', 1000.00, 3, 'prod_f5c82ec534236eb0.jpeg', 2, 6, 'available', '2026-12-17 08:06:52', '2026-12-17 08:06:52'),
(19, 'Sirbandi', 'women', 'The Sirbandi is a gold-tone head ornament with a central crescent moon and star pendant set with red inlay and a red stone. A chain of small flower links runs across the forehead and over the hair, and small leaf-shaped drops hang from the crescent. It is a bold piece for a bridal or festive look.', 'In tradition sirbandi is a head ornament worn by brides at weddings, usually with the chain across the forehead tied at the back of the hair. The crescent moon is a popular motif head ornaments, where \"Jun\" means moon. It is worn with traditional bridal dress  as well as  festival to complete the look.', 750.00, 5, 'prod_5c83d62c780bc76c.jpeg', 2, 6, 'available', '2026-12-17 08:10:22', '2026-12-17 08:10:22'),
(20, 'Nyapu Shikha', 'women', 'A gold-tone head ornament with a crescent at the top and a fan of fine, interlinked chains hanging below, each ending in a small decorative drop. It is pinned to the side of the hair and moves lightly when worn. It matches a traditional sari or haku patasi for weddings and festivals.', 'Chain head ornaments are an important part of Newa women\'s festival and bridal jewelry. The Nyapu Shikha, a head ornament of five sets of connected chains that resemble a hand fan, is pinned to the side of the hair and is worn with the haku patasi at festivals and ceremonies. It is said to symbolise the five elements (Pancha Tatwa).', 850.00, 4, 'prod_9bd6198af3d4cd80.jpeg', 2, 1, 'available', '2026-12-17 08:12:58', '2026-12-17 08:12:58'),
(21, 'Muga Mala (Tayo mala)', 'women', 'A long necklace of glossy red barrel-shaped beads with a gold-coloured pendant and small red bead drops. The deep red colour stands out against traditional dress and goes well with gold jewelry. It is light to wear and suits weddings and festivals.', 'Red bead and coral-style necklaces are widely worn with traditional Newa dress. A similar necklace, the Bhimpuma, is a simple string of red coral beads that people of any gender wear with traditional attire on special occasions. Red is regarded as an auspicious colour in Nepal and is common at weddings and festivals.', 1500.00, 3, 'prod_f8b23e8f27180f5b.webp', 2, 1, 'available', '2026-12-17 08:15:03', '2026-12-17 08:15:24'),
(22, 'Dhaka Saree', 'women', 'A traditional Dhaka-patterned saree set with bold woven geometric motifs, paired with a matching wrap-style blouse that has long sleeves and fine embroidered borders. The rich pattern and detailed finish give a striking, elegant look. It is a good choice for weddings, festivals and cultural events.', 'Dhaka is a traditional patterned textile of Nepal, woven with bold geometric designs. It is closely associated with the Limbu community of eastern Nepal, where it is used for the topi (cap), shawl, mekhli (wrap skirt) and sari, and it is also woven in Palpa. Dhaka is regarded as a symbol of Limbu cultural dress and of Nepali craftsmanship, and today it is worn at weddings, festivals and formal occasions.', 6500.00, 3, 'prod_5da2b738535c7a02.jpeg', 1, 4, 'available', '2026-12-17 08:17:45', '2026-12-17 08:17:45'),
(23, 'Gold plated Dalucha Earring', 'women', 'Gold-tone dome-shaped jhumka earrings with an ornate arched top and small hanging pendants that move as you walk. They have a hook fitting and carry detailed temple-style patterns. They are a good match for a sari or haku patasi at weddings and festivals.', 'Earrings are an important part of Newa women\'s traditional jewelry. Newa ornaments are known for fine metalwork and for religious and symbolic motifs inspired by temple and Buddhist art. They are worn with traditional dress at festivals, weddings and family ceremonies.', 400.00, 3, 'prod_1f452b6cd57dbdcc.webp', 2, 1, 'available', '2026-12-17 08:19:58', '2026-12-17 08:19:58'),
(24, 'Hamela Coin Gold Plated Mala', 'women', 'A traditional necklace of round gold-coloured coin pendants with inscribed patterns, strung on a green cord in two rows. The coins catch the light and make a statement piece for weddings and cultural events. It goes well with a red or black sari.', 'The coin necklace is a traditional ornament worn by women of many hill communities of Nepal, including the Rai, Chhetri and Gurung communities. Made from coin-style pendants, it has long been associated with prosperity and is worn at weddings, festivals and cultural events, often with a sari, gunyu cholo or other traditional dress.', 800.00, 6, 'prod_39831af9ab736eeb.webp', 2, 2, 'available', '2026-12-17 08:23:37', '2026-12-17 08:24:13'),
(25, 'Marwadi Gold plated', 'women', 'Marwadi earrings are traditional gold-tone hoop earrings with raised, thorn-like patterns carved around the front of each hoop. They are sold in pairs and have a secure fastening, so they are comfortable to wear for a whole day. Their bold, classic design goes well with a sari, gunyu cholo or other traditional outfit for weddings, festivals and everyday wear.', 'Marwadi (also written Marwari) earrings are traditional hoop earrings of the hill regions of Nepal, recognised by their thorn-like designs. They were traditionally made from pure gold and were often worn by older women as a valued family ornament. Today, lighter gold-plated versions are also worn by younger women with traditional dress, and the earrings are worn by Gurung women and other hill communities at festivals, weddings and everyday occasions.', 300.00, 4, 'prod_2a87ad6a035621fa.jpeg', 2, 5, 'available', '2026-12-17 08:26:26', '2026-12-17 08:26:26'),
(26, 'Rai Traditional Dress', 'men', 'A men\'s formal outfit made up of a tailored coat in a bold geometric Dhaka-style pattern in teal and copper, worn with a traditional patterned topi (cap) and a plain light shirt and trousers. The coat has a fitted cut, a notched collar and front buttons. The woven design gives it a rich, traditional look that stands out at weddings, festivals, cultural programs and formal events.', 'The Dhaka coat and the topi are among the best-known items of traditional Nepali men\'s formal wear. Dhaka is a handwoven patterned textile with geometric designs, closely associated with the Limbu community of eastern Nepal and also woven in Palpa. The topi is worn on formal and ceremonial occasions as a mark of Nepali identity, and a Dhaka coat with a topi is a popular choice at weddings, festivals and national events.', 5500.00, 4, 'prod_bb63601f8e71603d.jpeg', 1, 4, 'available', '2026-12-17 08:31:28', '2026-12-17 08:31:28'),
(27, 'Gold Plated Chadke Tilhari', 'women', 'The Chadke Tilhari is a traditional ornament made of many fine strands of green glass beads gathered into a long tassel, with a gold-coloured cylindrical bead and red accents at the top. It can be draped diagonally across the chest or worn as a long necklace. The deep green and gold colours complement a red or black sari and make it a graceful finishing touch for weddings, festivals and religious occasions.', 'The Tilhari is a traditional Nepali ornament worn by married women, made of strings of beads with a gold cylindrical pendant. It is regarded as an auspicious ornament and is associated with marital status and long life. Beaded jewelry in green, red and gold has long been worn at weddings, festivals and religious ceremonies, and the fine bead work shows the skill of local ornament makers.', 1700.00, 5, 'prod_62ba3b0f8a31389b.jpeg', 2, 5, 'available', '2026-12-17 08:36:24', '2026-12-17 08:36:24');

-- --------------------------------------------------------

--
-- Table structure for table `product_cultures`
--

DROP TABLE IF EXISTS `product_cultures`;
CREATE TABLE IF NOT EXISTS `product_cultures` (
  `product_id` int UNSIGNED NOT NULL,
  `culture_id` int UNSIGNED NOT NULL,
  PRIMARY KEY (`product_id`,`culture_id`),
  KEY `culture_id` (`culture_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `product_cultures`
--

INSERT INTO `product_cultures` (`product_id`, `culture_id`) VALUES
(1, 1),
(8, 1),
(13, 1),
(18, 1),
(20, 1),
(21, 1),
(23, 1),
(3, 2),
(8, 2),
(9, 2),
(11, 2),
(14, 2),
(17, 2),
(19, 2),
(24, 2),
(25, 2),
(4, 3),
(8, 3),
(10, 3),
(16, 3),
(18, 3),
(5, 4),
(9, 4),
(11, 4),
(15, 4),
(17, 4),
(19, 4),
(22, 4),
(24, 4),
(25, 4),
(26, 4),
(8, 5),
(11, 5),
(12, 5),
(17, 5),
(25, 5),
(27, 5),
(7, 6),
(8, 6),
(11, 6),
(12, 6),
(17, 6),
(18, 6),
(19, 6),
(25, 6),
(27, 6);

-- --------------------------------------------------------

--
-- Table structure for table `product_matches`
--

DROP TABLE IF EXISTS `product_matches`;
CREATE TABLE IF NOT EXISTS `product_matches` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `dress_id` int UNSIGNED NOT NULL,
  `jewelry_id` int UNSIGNED NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_product_matches_pair` (`dress_id`,`jewelry_id`),
  KEY `idx_product_matches_jewelry` (`jewelry_id`)
) ;

--
-- Dumping data for table `product_matches`
--

INSERT INTO `product_matches` (`id`, `dress_id`, `jewelry_id`) VALUES
(1, 1, 8),
(2, 1, 11),
(3, 3, 9),
(4, 4, 10),
(5, 5, 9),
(9, 7, 9),
(8, 7, 11);

-- --------------------------------------------------------

--
-- Table structure for table `product_occasions`
--

DROP TABLE IF EXISTS `product_occasions`;
CREATE TABLE IF NOT EXISTS `product_occasions` (
  `product_id` int UNSIGNED NOT NULL,
  `occasion_id` int UNSIGNED NOT NULL,
  PRIMARY KEY (`product_id`,`occasion_id`),
  KEY `idx_product_occasions_occasion` (`occasion_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `product_occasions`
--

INSERT INTO `product_occasions` (`product_id`, `occasion_id`) VALUES
(1, 1),
(3, 1),
(5, 1),
(8, 1),
(10, 1),
(11, 1),
(12, 1),
(13, 1),
(15, 1),
(16, 1),
(17, 1),
(18, 1),
(19, 1),
(20, 1),
(23, 1),
(24, 1),
(25, 1),
(27, 1),
(4, 2),
(5, 2),
(7, 2),
(8, 2),
(9, 2),
(10, 2),
(11, 2),
(12, 2),
(13, 2),
(14, 2),
(16, 2),
(17, 2),
(18, 2),
(19, 2),
(20, 2),
(21, 2),
(22, 2),
(23, 2),
(24, 2),
(25, 2),
(26, 2),
(27, 2),
(1, 3),
(3, 3),
(4, 3),
(7, 3),
(8, 3),
(9, 3),
(10, 3),
(11, 3),
(12, 3),
(13, 3),
(14, 3),
(16, 3),
(17, 3),
(18, 3),
(19, 3),
(20, 3),
(21, 3),
(22, 3),
(23, 3),
(25, 3),
(26, 3),
(27, 3);

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
CREATE TABLE IF NOT EXISTS `users` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `address` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `role` enum('customer','admin') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'customer',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `password`, `phone`, `address`, `role`, `created_at`, `updated_at`) VALUES
(1, 'Administrator', 'admin@hamroposhak.com', '$2y$10$wXTkQ5vCPuOwTlC/OtBBpeb8BxHUriySCEUW5MtTNuDT9sqQStAGq', NULL, NULL, 'admin', '2026-12-17 00:47:01', '2026-12-17 00:47:20'),
(2, 'Test Customer', 'test@hamroposhak.com', '$2y$10$IIYb3qxMtbPt6OeuFDoWX.WfYDrkwyJkpuzLSgfWxichyLcJME/VK', NULL, NULL, 'customer', '2026-12-17 00:47:02', '2026-12-17 00:47:20');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `products`
--
ALTER TABLE `products` ADD FULLTEXT KEY `ft_products_search` (`name`,`description`,`cultural_info`);

--
-- Constraints for dumped tables
--

--
-- Constraints for table `cart`
--
ALTER TABLE `cart`
  ADD CONSTRAINT `fk_cart_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_cart_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT;

--
-- Constraints for table `order_items`
--
ALTER TABLE `order_items`
  ADD CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_order_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE RESTRICT;

--
-- Constraints for table `order_status_history`
--
ALTER TABLE `order_status_history`
  ADD CONSTRAINT `fk_status_history_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_status_history_user` FOREIGN KEY (`changed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `products`
--
ALTER TABLE `products`
  ADD CONSTRAINT `fk_products_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_products_culture` FOREIGN KEY (`culture_id`) REFERENCES `cultures` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

--
-- Constraints for table `product_cultures`
--
ALTER TABLE `product_cultures`
  ADD CONSTRAINT `product_cultures_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `product_cultures_ibfk_2` FOREIGN KEY (`culture_id`) REFERENCES `cultures` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `product_matches`
--
ALTER TABLE `product_matches`
  ADD CONSTRAINT `fk_matches_dress` FOREIGN KEY (`dress_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_matches_jewelry` FOREIGN KEY (`jewelry_id`) REFERENCES `products` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `product_occasions`
--
ALTER TABLE `product_occasions`
  ADD CONSTRAINT `fk_po_occasion` FOREIGN KEY (`occasion_id`) REFERENCES `occasions` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_po_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
