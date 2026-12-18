-- ============================================================
--  HAMRO POSHAK — point every product at its real photo
--
--  Run this in the Supabase dashboard → SQL Editor.
--  Safe to run more than once.
--
--  The photos themselves live in the website folder:
--    assets/img/products/real/<slug>.jpg
--  so after running this, reload the site and every product
--  (home, shop, product page, complete look, cart, checkout,
--  orders, admin) shows the real photo.
-- ============================================================

update public.products p
   set image_url = v.image_url,
       updated_at = now()
  from (values
    ('Haku Patasi Sari',                     'assets/img/products/real/haku-patasi.jpg'),
    ('Newari Gunyo Cholo',                   'assets/img/products/real/newari-gunyo-cholo.jpg'),
    ('Newari Tilhari Pote Necklace',         'assets/img/products/real/newari-tilhari.jpg'),
    ('Newari Naugedi Necklace',              'assets/img/products/real/newari-naugedi.jpg'),
    ('Gurung Velvet Cholo & Patuki Set',     'assets/img/products/real/gurung-velvet-cholo.jpg'),
    ('Gurung Ghalek Cholo Set',              'assets/img/products/real/gurung-ghalek-cholo.jpg'),
    ('Gurung Naughari Necklace',             'assets/img/products/real/gurung-naughari.jpg'),
    ('Gurung Dhungri Earrings',              'assets/img/products/real/gurung-dhungri.jpg'),
    ('Magar Cholo with Patuki',              'assets/img/products/real/magar-cholo-patuki.jpg'),
    ('Magar Ghalek & Cholo (Festive)',       'assets/img/products/real/magar-ghalek-cholo.jpg'),
    ('Magar Jantar Necklace',                'assets/img/products/real/magar-jantar.jpg'),
    ('Magar Kalli Black Bead Necklace',      'assets/img/products/real/magar-kalli.jpg'),
    ('Tharu Mahilwa & Phariya Set (Mustard)', 'assets/img/products/real/tharu-mahilwa.jpg'),
    ('Tharu Phariya & Choli (Festive Green)', 'assets/img/products/real/tharu-phariya.jpg'),
    ('Tharu Silver Hansuli',                 'assets/img/products/real/tharu-hansuli.jpg'),
    ('Tharu Red Lac Bangles Set',            'assets/img/products/real/tharu-bangles.jpg'),
    ('Sherpa Bakhu with Pangden',            'assets/img/products/real/sherpa-bakhu.jpg'),
    ('Sherpa Chuba (Festive Coat)',          'assets/img/products/real/sherpa-chuba.jpg'),
    ('Coral & Turquoise Ghau Necklace',      'assets/img/products/real/sherpa-ghau.jpg'),
    ('Turquoise & Coral Drop Earrings',      'assets/img/products/real/sherpa-earrings.jpg'),
    ('Gunyo Cholo (Red Velvet)',             'assets/img/products/real/gunyo-cholo.jpg'),
    ('Dhaka Chaubandi Cholo',                'assets/img/products/real/dhaka-chaubandi.jpg'),
    ('Kundan Tilhari Pote Set',              'assets/img/products/real/kundan-tilhari.jpg'),
    ('Kundan Choker Necklace Set',           'assets/img/products/real/kundan-choker.jpg'),
    ('Daura Suruwal with Dhaka Topi',        'assets/img/products/real/daura-suruwal.jpg')
  ) as v(name, image_url)
 where p.name = v.name;

-- ------------------------------------------------------------
--  Check the result: every row should end in
--  assets/img/products/real/<name>.jpg  (expected: 25 of 25)
-- ------------------------------------------------------------
select count(*) filter (where image_url like 'assets/img/products/real/%.jpg') as updated,
       count(*)                                                                    as total_products
  from public.products;

select id, name, image_url
  from public.products
 order by id;
