-- Run after seed.sql. Imports distinct products from hamroposhak(1).sql.
-- Existing catalogue equivalents intentionally omitted: Haku Patasi,
-- Gurung Velvet Cholo, women's Tharu Traditional Dress, Chhetri Gunyo Cholo,
-- Potey/Tilhari necklaces, Dhungri Earrings, and Daura Suruwal.
-- The legacy dump has two products named "Rai Traditional Dress"; the
-- gender distinction is included in the names because seed.sql has no gender column.

begin;

with legacy_products (
  name,
  description,
  cultural_background,
  price,
  stock,
  image_url,
  culture_slug,
  category_slug,
  occasion_slug,
  is_featured,
  is_active
) as (
  values
    (
      'Rai Women''s Traditional Dress',
      'A traditional outfit of the Rai community, consisting of a wrapped cloth, a blouse and a patuka waist cloth. Its warm colours and simple layers make it suitable for weddings and cultural gatherings, and it goes well with gold earrings and beaded necklaces.',
      'The Rai are an indigenous community of eastern Nepal with their own languages, rituals and traditional clothing. Traditional dress is worn during important life ceremonies and community festivals and reflects the identity of the Kirat people.',
      7800.00, 4, 'assets/img/products/real/prod_9170fd49c2bd0855.jpeg',
      'nepali', 'cholo-patuki', 'wedding', false, true
    ),
    (
      'Tharu Silver Jewelry Set',
      'A traditional silver-style jewelry set with a heavy necklace and matching ornaments, made to go with colourful Tharu clothing. It is a standout piece for festivals and cultural performances.',
      'Silver ornaments are an important part of traditional Tharu women attire in the Terai region and are worn in large sets during festivals and cultural events.',
      5500.00, 5, 'assets/img/products/real/prod_58214518a76e1474.jpeg',
      'tharu', 'necklace', 'maghi', false, true
    ),
    (
      'Newari Men''s Attire',
      'The tapalan is a long, knee-length, double-breasted shirt. It is worn with suruwal, tight-fitting trousers that fit closely at the ankles. A waistcoat or coat is often added, along with a cotton waist cloth (patuka) and a black cap. The Bhadgaule topi, a black cap from the Bhaktapur (Bhadgaon) area, is essential for festivals.',
      'The Newar are the original inhabitants of the Kathmandu Valley. Men wear this dress for the Nepal Sambat New Year parade and for wedding processions. The daura suruwal that is now Nepal''s national men''s dress is a modern adaptation of the tapalan.',
      6500.00, 5, 'assets/img/products/real/prod_4fb7c4bbf5a3f49d.jpeg',
      'newar', 'daura-suruwal', 'cultural-program', false, true
    ),
    (
      'Gurung Men''s Attire',
      'The bhoto is a blouse-style shirt tied across the front of the body. The jama is a kilt-like garment wrapped around the waist and tied with a belt, with a khukuri (traditional knife) slid into the belt. A white cloth (bhangra) is worn across the chest in an X shape. A Nepali topi usually completes the outfit. At Tamu Lhosar, men wear the bhangra with a kachhad, a short sarong.',
      'The Gurung traditionally live in the Annapurna region of central Nepal, in districts such as Lamjung, Kaski, Syangja, and Gorkha. Tamu Lhosar is their New Year festival, when families dress in traditional clothing for parades and celebrations. The pachauri, a shawl, is the most consistent piece of traditional Gurung dress.',
      4500.00, 7, 'assets/img/products/real/prod_3101858fcd3392cd.jpeg',
      'gurung', 'daura-suruwal', 'cultural-program', false, true
    ),
    (
      'Rai''s Men Attire',
      'The paga is a pointed, usually white or cream cap tied at the back with long strips. The taga is a long garment worn over other clothes. Other pieces include the sandokpa (an upper-body cloth), the sungrehba (a coat-like upper garment), and lapetta and pagappa (upper-body cloths). Many Limbu men also wear the Dhaka topi, and some wear daura suruwal.',
      'The Limbu are one of Nepal''s Kirati indigenous peoples. Men wear the taga in white during the mangsewa worship ritual, since white symbolizes purity. The Limbu of Sikkim, India, still wear traditional Limbu clothing. Some sources say the traditional dress was set aside under a national "one dress" policy.',
      8000.00, 8, 'assets/img/products/real/prod_c578125494908b53.jpeg',
      'nepali', 'daura-suruwal', 'cultural-program', false, true
    ),
    (
      'Tharu Men''s Traditional Dress',
      'The mardani is a light cotton dhoti, and the phad is a type of inner wear. Men also wear a daura with a white dhoti, and wealthier families add a sadhri, a waistcoat. For fieldwork, men wear a bamboo hat (shyamung) and often carry a sickle at the waist.',
      'The Tharu live across the Terai plains and have many distinct groups, each with its own dress and customs. Their clothing reflects their agricultural lifestyle. Tharu men''s dress is facing pressure from modernization, so the site could note that these traditions are being preserved.',
      5500.00, 2, 'assets/img/products/real/prod_3103c5af6fc23bc3.jpeg',
      'tharu', 'daura-suruwal', 'daily-wear', false, true
    ),
    (
      'Chaubandi Cholo',
      'A traditional wrap-front blouse with a stand collar, long sleeves, and tie strings with tassels at the side. It is available in rich colours with a woven pattern and silver embroidered borders on the collar, front edge and sleeves. It can be worn with a sari, gunyu or skirt, and suits weddings, festivals and religious ceremonies.',
      'The name Chaubandi comes from "chau" (four) and "bandi" (ties), referring to the strings that fasten the blouse. The Chaubandi Choli is a traditional garment worn by women in many hill communities of Nepal, and it is often worn with a patuka waist cloth for weddings, festivals and religious occasions. Embroidery and tassels reflect the craftsmanship of Nepali tailors and embroiderers.',
      1500.00, 4, 'assets/img/products/real/prod_fba8a15af6829458.jpeg',
      'nepali', 'gunyo-cholo', 'wedding', false, true
    ),
    (
      'Kalli (SIlver plated ANklets)',
      'Kalli are traditional thick silver anklets with a textured surface and decorative rounded and pointed ends. They are worn in pairs around the ankles and give a graceful look with a sari or other traditional outfit. They suit weddings, festivals and cultural events.',
      'Kalli are silver anklets worn by Newa women and by many other communities of Nepal. Among the Newa, kalli are made in several styles, such as the thick sinhakhwa kalli with a carved lion face. They are worn at festivals, weddings and religious ceremonies, and silver anklets are also traditionally given to babies, because of a belief that silver keeps evil spirits away.',
      1000.00, 3, 'assets/img/products/real/prod_f5c82ec534236eb0.jpeg',
      'newar', 'necklace', 'wedding', false, true
    ),
    (
      'Sirbandi',
      'The Sirbandi is a gold-tone head ornament with a central crescent moon and star pendant set with red inlay and a red stone. A chain of small flower links runs across the forehead and over the hair, and small leaf-shaped drops hang from the crescent. It is a bold piece for a bridal or festive look.',
      'In tradition sirbandi is a head ornament worn by brides at weddings, usually with the chain across the forehead tied at the back of the hair. The crescent moon is a popular motif head ornaments, where "Jun" means moon. It is worn with traditional bridal dress as well as festival to complete the look.',
      750.00, 5, 'assets/img/products/real/prod_5c83d62c780bc76c.jpeg',
      'nepali', 'necklace', 'wedding', false, true
    ),
    (
      'Nyapu Shikha',
      'A gold-tone head ornament with a crescent at the top and a fan of fine, interlinked chains hanging below, each ending in a small decorative drop. It is pinned to the side of the hair and moves lightly when worn. It matches a traditional sari or haku patasi for weddings and festivals.',
      'Chain head ornaments are an important part of Newa women''s festival and bridal jewelry. The Nyapu Shikha, a head ornament of five sets of connected chains that resemble a hand fan, is pinned to the side of the hair and is worn with the haku patasi at festivals and ceremonies. It is said to symbolise the five elements (Pancha Tatwa).',
      850.00, 4, 'assets/img/products/real/prod_9bd6198af3d4cd80.jpeg',
      'newar', 'necklace', 'wedding', false, true
    ),
    (
      'Muga Mala (Tayo mala)',
      'A long necklace of glossy red barrel-shaped beads with a gold-coloured pendant and small red bead drops. The deep red colour stands out against traditional dress and goes well with gold jewelry. It is light to wear and suits weddings and festivals.',
      'Red bead and coral-style necklaces are widely worn with traditional Newa dress. A similar necklace, the Bhimpuma, is a simple string of red coral beads that people of any gender wear with traditional attire on special occasions. Red is regarded as an auspicious colour in Nepal and is common at weddings and festivals.',
      1500.00, 3, 'assets/img/products/real/prod_f8b23e8f27180f5b.webp',
      'newar', 'necklace', 'wedding', false, true
    ),
    (
      'Dhaka Saree',
      'A traditional Dhaka-patterned saree set with bold woven geometric motifs, paired with a matching wrap-style blouse that has long sleeves and fine embroidered borders. The rich pattern and detailed finish give a striking, elegant look. It is a good choice for weddings, festivals and cultural events.',
      'Dhaka is a traditional patterned textile of Nepal, woven with bold geometric designs. It is closely associated with the Limbu community of eastern Nepal, where it is used for the topi (cap), shawl, mekhli (wrap skirt) and sari, and it is also woven in Palpa. Dhaka is regarded as a symbol of Limbu cultural dress and of Nepali craftsmanship, and today it is worn at weddings, festivals and formal occasions.',
      6500.00, 3, 'assets/img/products/real/prod_5da2b738535c7a02.jpeg',
      'nepali', 'sari', 'wedding', false, true
    ),
    (
      'Gold plated Dalucha Earring',
      'Gold-tone dome-shaped jhumka earrings with an ornate arched top and small hanging pendants that move as you walk. They have a hook fitting and carry detailed temple-style patterns. They are a good match for a sari or haku patasi at weddings and festivals.',
      'Earrings are an important part of Newa women''s traditional jewelry. Newa ornaments are known for fine metalwork and for religious and symbolic motifs inspired by temple and Buddhist art. They are worn with traditional dress at festivals, weddings and family ceremonies.',
      400.00, 3, 'assets/img/products/real/prod_1f452b6cd57dbdcc.webp',
      'newar', 'earrings', 'wedding', false, true
    ),
    (
      'Hamela Coin Gold Plated Mala',
      'A traditional necklace of round gold-coloured coin pendants with inscribed patterns, strung on a green cord in two rows. The coins catch the light and make a statement piece for weddings and cultural events. It goes well with a red or black sari.',
      'The coin necklace is a traditional ornament worn by women of many hill communities of Nepal, including the Rai, Chhetri and Gurung communities. Made from coin-style pendants, it has long been associated with prosperity and is worn at weddings, festivals and cultural events, often with a sari, gunyu cholo or other traditional dress.',
      800.00, 6, 'assets/img/products/real/prod_39831af9ab736eeb.webp',
      'gurung', 'necklace', 'wedding', false, true
    ),
    (
      'Marwadi Gold plated',
      'Marwadi earrings are traditional gold-tone hoop earrings with raised, thorn-like patterns carved around the front of each hoop. They are sold in pairs and have a secure fastening, so they are comfortable to wear for a whole day. Their bold, classic design goes well with a sari, gunyu cholo or other traditional outfit for weddings, festivals and everyday wear.',
      'Marwadi (also written Marwari) earrings are traditional hoop earrings of the hill regions of Nepal, recognised by their thorn-like designs. They were traditionally made from pure gold and were often worn by older women as a valued family ornament. Today, lighter gold-plated versions are also worn by younger women with traditional dress, and the earrings are worn by Gurung women and other hill communities at festivals, weddings and everyday occasions.',
      300.00, 4, 'assets/img/products/real/prod_2a87ad6a035621fa.jpeg',
      'nepali', 'earrings', 'wedding', false, true
    ),
    (
      'Rai Men''s Traditional Dress',
      'A men''s formal outfit made up of a tailored coat in a bold geometric Dhaka-style pattern in teal and copper, worn with a traditional patterned topi (cap) and a plain light shirt and trousers. The coat has a fitted cut, a notched collar and front buttons. The woven design gives it a rich, traditional look that stands out at weddings, festivals, cultural programs and formal events.',
      'The Dhaka coat and the topi are among the best-known items of traditional Nepali men''s formal wear. Dhaka is a handwoven patterned textile with geometric designs, closely associated with the Limbu community of eastern Nepal and also woven in Palpa. The topi is worn on formal and ceremonial occasions as a mark of Nepali identity, and a Dhaka coat with a topi is a popular choice at weddings, festivals and national events.',
      5500.00, 4, 'assets/img/products/real/prod_bb63601f8e71603d.jpeg',
      'nepali', 'daura-suruwal', 'cultural-program', false, true
    ),
    (
      'Gold Plated Chadke Tilhari',
      'The Chadke Tilhari is a traditional ornament made of many fine strands of green glass beads gathered into a long tassel, with a gold-coloured cylindrical bead and red accents at the top. It can be draped diagonally across the chest or worn as a long necklace. The deep green and gold colours complement a red or black sari and make it a graceful finishing touch for weddings, festivals and religious occasions.',
      'The Tilhari is a traditional Nepali ornament worn by married women, made of strings of beads with a gold cylindrical pendant. It is regarded as an auspicious ornament and is associated with marital status and long life. Beaded jewelry in green, red and gold has long been worn at weddings, festivals and religious ceremonies, and the fine bead work shows the skill of local ornament makers.',
      1700.00, 5, 'assets/img/products/real/prod_62ba3b0f8a31389b.jpeg',
      'nepali', 'tilhari', 'wedding', false, true
    )
)
insert into public.products (
  name,
  description,
  cultural_background,
  price,
  stock,
  image_url,
  culture_id,
  category_id,
  occasion_id,
  is_featured,
  is_active
)
select
  lp.name,
  lp.description,
  lp.cultural_background,
  lp.price,
  lp.stock,
  lp.image_url,
  (select id from public.cultures where slug = lp.culture_slug),
  (select id from public.categories where slug = lp.category_slug),
  (select id from public.occasions where slug = lp.occasion_slug),
  lp.is_featured,
  lp.is_active
from legacy_products lp
where not exists (
  select 1
  from public.products existing
  where lower(btrim(existing.name)) = lower(btrim(lp.name))
);

commit;
