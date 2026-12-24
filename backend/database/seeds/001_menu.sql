WITH r AS (
  INSERT INTO restaurants (name) VALUES ('Three Bits') RETURNING id
), c AS (
  INSERT INTO menu_categories (restaurant_id, name)
  SELECT id, 'Momo' FROM r RETURNING id
)
INSERT INTO menu_items (category_id, name, description, price)
SELECT c.id, v.name, v.description, v.price
FROM c, (VALUES
  ('Chicken Momo', 'Steamed, 10 pieces', 180),
  ('Veg Momo', 'Steamed, 10 pieces', 140)
) AS v(name, description, price);