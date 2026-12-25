/* ==========================================================================
   ONYX — Catalog, Editorial, Payment, Courier & Admin Seed Data
   ========================================================================== */

window.ONYX_DATA = {
  currencies: {
    INR: { code: "INR", symbol: "₹", rate: 1, label: "INR ₹" },
    USD: { code: "USD", symbol: "$", rate: 1 / 84, label: "USD $" },
    EUR: { code: "EUR", symbol: "€", rate: 1 / 91, label: "EUR €" }
  },

  collections: [
    {
      id: "oversized-tees",
      index: "01",
      name: "Oversized T-Shirts",
      short: "320 GSM architectural jersey",
      image: "assets/images/tee-black-front.webp?v=2",
      span: "span-6",
      icon: '<path d="M8 4l4 2 4-2 4 3-2.5 4-1.5-1v10H8V10l-1.5 1L4 7l4-3z"/>'
    },
    {
      id: "premium-hoodies",
      index: "02",
      name: "Premium Hoodies",
      short: "520 GSM double-layer structured fleece",
      image: "assets/images/hoodie-black-front.webp?v=2",
      span: "span-6",
      icon: '<path d="M12 3c-2.5 0-4 2-4 4l-4 3 1.5 4L8 13v8h8v-8l2.5 1L20 10l-4-3c0-2-1.5-4-4-4z"/>'
    },
    {
      id: "joggers",
      index: "03",
      name: "Joggers",
      short: "Tailored pintuck cotton-wool drape",
      image: "assets/images/joggers-black-front.webp?v=2",
      span: "span-4",
      icon: '<path d="M7 3h10l1 18h-4l-2-11-2 11H6L7 3z"/>'
    },
    {
      id: "minimal-shirts",
      index: "04",
      name: "Minimal Shirts",
      short: "Japanese poplin concealed placket",
      image: "assets/images/shirt-black-front.webp?v=2",
      span: "span-4",
      icon: '<path d="M9 3l3 2 3-2 4 3-2 15H7L5 6l4-3zm3 2v16"/>'
    },
    {
      id: "luxury-accessories",
      index: "05",
      name: "Luxury Accessories",
      short: "Calfskin, titanium & smoked acetate",
      image: "assets/images/accessories-collection.webp?v=2",
      span: "span-4",
      icon: '<rect x="5" y="9" width="14" height="11" rx="2"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>'
    }
  ],

  products: [
    {
      id: "onyx-001",
      slug: "monolith-320-tee-obsidian",
      name: "Monolith 320 Tee — Obsidian",
      category: "Oversized T-Shirts",
      priceINR: 4990,
      comparePriceINR: 5990,
      rating: 4.9,
      reviewCount: 48,
      popularity: 98,
      soldCount: 412,
      isNew: true,
      isBestSeller: true,
      badge: "BEST SELLER",
      fit: "Oversized",
      colorName: "Obsidian Black",
      colorKey: "Black",
      inStock: true,
      stockQty: 36,
      createdAt: "2026-12-10",
      gsm: "320 GSM",
      material: "100% Long-Staple Organic Combed Cotton",
      origin: "Cut & sewn in Bengaluru Atelier",
      care: "Cold gentle wash inside out. Do not tumble dry. Steam lightly to retain mock-rib collar structure.",
      description: "Engineered with a wide dropped shoulder and structured 28mm mock-rib collar that refuses to sag. Knitted tightly from long-staple organic cotton for a matte, cool-hand finish and sculptural drape.",
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      colors: [
        { name: "Obsidian Black", hex: "#141414", image: "assets/images/tee-black-front.webp?v=2" },
        { name: "Washed Slate", hex: "#4D4F52", image: "assets/images/tee-slate-front.webp?v=2" },
        { name: "Graphite Dust", hex: "#767676", image: "assets/images/tee-graphite-front.webp?v=2" }
      ],
      images: [
        "assets/images/tee-black-front.webp?v=2",
        "assets/images/tee-black-back.webp?v=2",
        "assets/images/detail-tee-drape.webp?v=2",
        "assets/images/tee-graphite-front.webp?v=2"
      ],
      tags: ["black", "obsidian", "tee", "tshirt", "t-shirt", "oversized", "summer", "cotton", "minimal", "heavyweight", "320", "basic", "streetwear"],
      reviews: [
        { author: "Arjun M.", city: "Mumbai", rating: 5, date: "14 Dec 2026", verified: true, text: "The collar sits remarkably flat and the drape feels twice the price. Replaced every basic black tee in my wardrobe." },
        { author: "Rohan S.", city: "New Delhi", rating: 5, date: "02 Dec 2026", verified: true, text: "Heavy without feeling stiff. Ordered M for a clean boxy silhouette — exactly as pictured." }
      ]
    },
    {
      id: "onyx-002",
      slug: "apex-double-hood-pullover-obsidian",
      name: "Apex Double-Hood Pullover",
      category: "Premium Hoodies",
      priceINR: 8990,
      comparePriceINR: null,
      rating: 4.9,
      reviewCount: 62,
      popularity: 100,
      soldCount: 528,
      isNew: true,
      isBestSeller: true,
      badge: "NEW DROP",
      fit: "Boxy",
      colorName: "Obsidian Black",
      colorKey: "Black",
      inStock: true,
      stockQty: 24,
      createdAt: "2026-12-18",
      gsm: "520 GSM",
      material: "100% Brushed Loopback Cotton Fleece",
      origin: "Crafted in Tirupur & Finished in Mumbai",
      care: "Hand wash or delicate cold cycle. Dry flat in shade away from direct sunlight.",
      description: "Zero drawstrings, zero noise. Our signature architectural hoodie features a self-standing double-layered hood, concealed kangaroo welt seams, and ultra-dense 520 GSM brushed interior fleece.",
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      colors: [
        { name: "Obsidian Black", hex: "#141414", image: "assets/images/hoodie-black-front.webp?v=2" },
        { name: "Titanium Ash", hex: "#8E8E90", image: "assets/images/hoodie-ash-front.webp?v=2" }
      ],
      images: [
        "assets/images/hoodie-black-front.webp?v=2",
        "assets/images/lookbook-monolith.webp?v=2",
        "assets/images/detail-hoodie-fleece.webp?v=2",
        "assets/images/hoodie-ash-front.webp?v=2"
      ],
      tags: ["black", "obsidian", "hoodie", "pullover", "winter", "heavyweight", "fleece", "oversized", "boxy", "warm", "streetwear", "520"],
      reviews: [
        { author: "Kabir N.", city: "Bengaluru", rating: 5, date: "19 Dec 2026", verified: true, text: "The double-layer hood holds shape effortlessly. Zero strings makes it look genuinely couture." },
        { author: "Zoya K.", city: "Hyderabad", rating: 5, date: "11 Dec 2026", verified: true, text: "Incredibly warm and structured. The packaging alone felt like unboxing fine hardware." }
      ]
    },
    {
      id: "onyx-003",
      slug: "vector-pintuck-jogger-obsidian",
      name: "Vector Pintuck Jogger",
      category: "Joggers",
      priceINR: 6990,
      comparePriceINR: 7990,
      rating: 4.8,
      reviewCount: 31,
      popularity: 92,
      soldCount: 289,
      isNew: true,
      isBestSeller: true,
      badge: "BEST SELLER",
      fit: "Tailored",
      colorName: "Obsidian Black",
      colorKey: "Black",
      inStock: true,
      stockQty: 19,
      createdAt: "2026-12-08",
      gsm: "410 GSM",
      material: "72% Organic Cotton, 28% Fine Merino Wool",
      origin: "Tailored in Mumbai Atelier",
      care: "Gentle cold wash. Reshape ankle cuffs while damp.",
      description: "Where tailored trouser geometry meets relaxed lounge comfort. Finished with stitched permanent front pintucks, deep matte pocket bags, and CNC-turned brushed titanium drawcord aglets.",
      sizes: ["XS", "S", "M", "L", "XL"],
      colors: [
        { name: "Obsidian Black", hex: "#141414", image: "assets/images/joggers-black-front.webp?v=2" },
        { name: "Slate Charcoal", hex: "#5A5A5C", image: "assets/images/joggers-slate-front.webp?v=2" }
      ],
      images: [
        "assets/images/joggers-black-front.webp?v=2",
        "assets/images/detail-jogger-aglet.webp?v=2",
        "assets/images/detail-jogger-cuff.webp?v=2",
        "assets/images/joggers-slate-front.webp?v=2"
      ],
      tags: ["black", "joggers", "pants", "trousers", "pintuck", "tailored", "titanium", "travel", "lounge", "minimal"],
      reviews: [
        { author: "Dev R.", city: "Pune", rating: 5, date: "09 Dec 2026", verified: true, text: "The metal aglets and front crease make these acceptable even at dinner. Absolute game changer." }
      ]
    },
    {
      id: "onyx-004",
      slug: "linear-poplin-overshirt-obsidian",
      name: "Linear Poplin Overshirt",
      category: "Minimal Shirts",
      priceINR: 7490,
      comparePriceINR: null,
      rating: 4.9,
      reviewCount: 27,
      popularity: 90,
      soldCount: 214,
      isNew: true,
      isBestSeller: false,
      badge: "NEW DROP",
      fit: "Boxy",
      colorName: "Obsidian Black",
      colorKey: "Black",
      inStock: true,
      stockQty: 15,
      createdAt: "2026-12-16",
      gsm: "195 GSM",
      material: "100% High-Density Japanese Cotton Poplin",
      origin: "Woven in Okayama, Finished in Bengaluru",
      care: "Dry clean or cold machine wash. Steam from reverse side.",
      description: "A minimalist shirt engineered with a clean concealed button placket and crisp knife-pleat back yoke. Wear solo with tailored joggers or open over a 320 GSM Monolith Tee.",
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: [
        { name: "Obsidian Black", hex: "#141414", image: "assets/images/shirt-black-front.webp?v=2" },
        { name: "Silver Bone", hex: "#9E9E9E", image: "assets/images/shirt-silver-front.webp?v=2" }
      ],
      images: [
        "assets/images/shirt-black-front.webp?v=2",
        "assets/images/detail-shirt-placket.webp?v=2",
        "assets/images/shirt-silver-front.webp?v=2",
        "assets/images/lookbook-monolith.webp?v=2"
      ],
      tags: ["black", "shirt", "overshirt", "minimal", "poplin", "formal", "evening", "layering", "boxy", "japanese"],
      reviews: [
        { author: "Siddharth V.", city: "Mumbai", rating: 5, date: "17 Dec 2026", verified: true, text: "Paper-crisp drape and zero visible buttons. Effortlessly sharp." }
      ]
    },
    {
      id: "onyx-005",
      slug: "monolith-320-tee-washed-slate",
      name: "Monolith 320 Tee — Washed Slate",
      category: "Oversized T-Shirts",
      priceINR: 5290,
      comparePriceINR: null,
      rating: 4.8,
      reviewCount: 22,
      popularity: 88,
      soldCount: 196,
      isNew: true,
      isBestSeller: false,
      badge: "NEW DROP",
      fit: "Oversized",
      colorName: "Washed Slate",
      colorKey: "Slate",
      inStock: true,
      stockQty: 28,
      createdAt: "2026-12-14",
      gsm: "320 GSM",
      material: "100% Enzyme-Washed Organic Cotton",
      origin: "Bengaluru Atelier",
      care: "Cold wash separately first time. Dry flat.",
      description: "Garment-dyed and mineral-washed in small batches to reveal subtle titanium highlights along the seams and collar ribbing. Relaxed unisex silhouette built to soften with every wear.",
      sizes: ["XS", "S", "M", "L", "XL"],
      colors: [
        { name: "Washed Slate", hex: "#505255", image: "assets/images/tee-slate-front.webp?v=2" },
        { name: "Obsidian Black", hex: "#141414", image: "assets/images/tee-black-front.webp?v=2" }
      ],
      images: [
        "assets/images/tee-slate-front.webp?v=2",
        "assets/images/detail-tee-slate.webp?v=2",
        "assets/images/tee-black-back.webp?v=2",
        "assets/images/tee-black-front.webp?v=2"
      ],
      tags: ["grey", "gray", "slate", "washed", "tee", "tshirt", "t-shirt", "oversized", "unisex", "women", "men", "cotton"],
      reviews: [
        { author: "Ananya D.", city: "Bengaluru", rating: 5, date: "18 Dec 2026", verified: true, text: "The mineral wash tone is sublime in daylight. Slightly oversized perfection." }
      ]
    },
    {
      id: "onyx-006",
      slug: "basalt-calfskin-sling-bag",
      name: "Basalt Full-Grain Sling Bag",
      category: "Luxury Accessories",
      priceINR: 14990,
      comparePriceINR: 17500,
      rating: 5.0,
      reviewCount: 19,
      popularity: 95,
      soldCount: 118,
      isNew: true,
      isBestSeller: true,
      badge: "LIMITED",
      fit: "Structured",
      colorName: "Obsidian Black",
      colorKey: "Black",
      inStock: true,
      stockQty: 9,
      createdAt: "2026-12-12",
      gsm: "1.6 mm Hide",
      material: "Full-Grain Italian Calfskin, Brushed Titanium Zip",
      origin: "Hand-finished in Florence & Mumbai",
      care: "Condition twice annually with neutral balm. Store inside provided cotton dust bag.",
      description: "Sculpted soft-grain matte calfskin with a recessed brushed-titanium zipper and adjustable architectural strap. Sized for daily essentials without breaking a clean minimalist silhouette.",
      sizes: ["ONE SIZE"],
      colors: [{ name: "Obsidian Black", hex: "#141414", image: "assets/images/acc-sling-bag.webp?v=2" }],
      images: [
        "assets/images/acc-sling-bag.webp?v=2",
        "assets/images/accessories-collection.webp?v=2",
        "assets/images/editorial-craft.webp?v=2"
      ],
      tags: ["black", "bag", "sling", "crossbody", "leather", "calfskin", "accessory", "accessories", "luxury", "gift", "limited"],
      reviews: [
        { author: "Vikram T.", city: "New Delhi", rating: 5, date: "10 Dec 2026", verified: true, text: "Leather grain and zipper weight rival European heritage houses at triple the price." }
      ]
    },
    {
      id: "onyx-007",
      slug: "titanium-link-bracelet-01",
      name: "Titanium Link Bracelet 01",
      category: "Luxury Accessories",
      priceINR: 6490,
      comparePriceINR: null,
      rating: 4.9,
      reviewCount: 24,
      popularity: 89,
      soldCount: 164,
      isNew: false,
      isBestSeller: true,
      badge: "SIGNATURE",
      fit: "Structured",
      colorName: "Titanium Silver",
      colorKey: "Silver",
      inStock: true,
      stockQty: 22,
      createdAt: "2026-11-22",
      gsm: "58 g Solid",
      material: "Grade 5 Brushed Solid Titanium",
      origin: "Precision CNC-milled",
      care: "Wipe with dry microfiber cloth to preserve satin brushing.",
      description: "Architectural rectangular links machined from solid Grade 5 titanium with a satin matte finish and seamless integrated box clasp. Hypoallergenic, featherweight, and virtually indestructible.",
      sizes: ["S/M", "M/L"],
      colors: [{ name: "Titanium Silver", hex: "#B8B8B8", image: "assets/images/acc-bracelet.webp?v=2" }],
      images: [
        "assets/images/acc-bracelet.webp?v=2",
        "assets/images/accessories-collection.webp?v=2",
        "assets/images/editorial-craft.webp?v=2"
      ],
      tags: ["silver", "titanium", "bracelet", "jewelry", "jewellery", "accessory", "accessories", "gift", "minimal", "metal"],
      reviews: [
        { author: "Karan P.", city: "Chandigarh", rating: 5, date: "04 Dec 2026", verified: true, text: "Satin titanium finish never looks flashy. Pairs with every watch and monochrome fit." }
      ]
    },
    {
      id: "onyx-008",
      slug: "apex-double-hood-titanium-ash",
      name: "Apex Hoodie — Titanium Ash",
      category: "Premium Hoodies",
      priceINR: 9290,
      comparePriceINR: 10990,
      rating: 4.8,
      reviewCount: 17,
      popularity: 85,
      soldCount: 142,
      isNew: true,
      isBestSeller: false,
      badge: "LIMITED",
      fit: "Boxy",
      colorName: "Titanium Ash",
      colorKey: "Silver",
      inStock: true,
      stockQty: 11,
      createdAt: "2026-12-19",
      gsm: "520 GSM",
      material: "100% Brushed Loopback Cotton Fleece",
      origin: "Mumbai Atelier",
      care: "Cold gentle wash inside out. Lay flat to dry.",
      description: "Our flagship 520 GSM structured double-hood silhouette rendered in a cool muted titanium ash tone. Subtle contrast against matte black tailored trousers or pintuck joggers.",
      sizes: ["XS", "S", "M", "L", "XL"],
      colors: [
        { name: "Titanium Ash", hex: "#8E8E90", image: "assets/images/hoodie-ash-front.webp?v=2" },
        { name: "Obsidian Black", hex: "#141414", image: "assets/images/hoodie-black-front.webp?v=2" }
      ],
      images: [
        "assets/images/hoodie-ash-front.webp?v=2",
        "assets/images/detail-hoodie-fleece.webp?v=2",
        "assets/images/hoodie-black-front.webp?v=2"
      ],
      tags: ["silver", "grey", "ash", "hoodie", "winter", "boxy", "oversized", "heavyweight", "fleece"],
      reviews: [
        { author: "Meera G.", city: "Jaipur", rating: 5, date: "20 Dec 2026", verified: true, text: "Exactly the muted silver-grey I wanted. No cheap blue undertone." }
      ]
    },
    {
      id: "onyx-009",
      slug: "smoked-acetate-frame-04",
      name: "Smoked Acetate Frame 04",
      category: "Luxury Accessories",
      priceINR: 8490,
      comparePriceINR: null,
      rating: 4.9,
      reviewCount: 14,
      popularity: 84,
      soldCount: 97,
      isNew: false,
      isBestSeller: false,
      badge: "ARCHIVE",
      fit: "Structured",
      colorName: "Obsidian Smoke",
      colorKey: "Black",
      inStock: true,
      stockQty: 14,
      createdAt: "2026-11-15",
      gsm: "8 mm Block",
      material: "Hand-Polished Japanese Acetate & CR-39 UV400 Lenses",
      origin: "Sabae / Mumbai",
      care: "Rinse lenses gently and store inside rigid matte case.",
      description: "Bold architectural bevels sculpted from 8mm Japanese cellulose acetate with five-barrel titanium hinges and neutral smoked grey lenses for true-color clarity.",
      sizes: ["ONE SIZE"],
      colors: [{ name: "Obsidian Smoke", hex: "#1C1C1C", image: "assets/images/acc-eyewear.webp?v=2" }],
      images: [
        "assets/images/acc-eyewear.webp?v=2",
        "assets/images/accessories-collection.webp?v=2"
      ],
      tags: ["sunglasses", "eyewear", "shades", "black", "acetate", "accessory", "accessories", "luxury", "gift"],
      reviews: [
        { author: "Nikhil B.", city: "Goa", rating: 5, date: "01 Dec 2026", verified: true, text: "Balanced weight on the bridge, crisp smoked tint, zero garish logos on the temple." }
      ]
    },
    {
      id: "onyx-010",
      slug: "brushed-wool-6-panel-cap",
      name: "Brushed Wool 6-Panel Cap",
      category: "Luxury Accessories",
      priceINR: 3490,
      comparePriceINR: 3990,
      rating: 4.8,
      reviewCount: 38,
      popularity: 91,
      soldCount: 310,
      isNew: true,
      isBestSeller: true,
      badge: "BEST SELLER",
      fit: "Relaxed",
      colorName: "Obsidian Black",
      colorKey: "Black",
      inStock: true,
      stockQty: 41,
      createdAt: "2026-12-05",
      gsm: "340 GSM Wool",
      material: "80% Brushed Merino Wool, 20% Cashmere",
      origin: "Mumbai Atelier",
      care: "Spot clean with cool damp cloth. Brush gently with garment brush.",
      description: "Unstructured six-panel silhouette cut from matte brushed wool-cashmere blend with zero front embroidery and a dark anodized titanium rear slide clasp.",
      sizes: ["ONE SIZE"],
      colors: [{ name: "Obsidian Black", hex: "#161616", image: "assets/images/cap-black-front.webp?v=2" }],
      images: [
        "assets/images/cap-black-front.webp?v=2",
        "assets/images/detail-cap-clasp.webp?v=2"
      ],
      tags: ["black", "cap", "hat", "wool", "cashmere", "accessory", "accessories", "minimal", "gift", "under 5000"],
      reviews: [
        { author: "Aarav J.", city: "Ahmedabad", rating: 5, date: "13 Dec 2026", verified: true, text: "Finally a cap without giant logos. The dark metal clasp and cashmere texture are immaculate." }
      ]
    },
    {
      id: "onyx-011",
      slug: "linear-poplin-overshirt-silver-bone",
      name: "Linear Overshirt — Silver Bone",
      category: "Minimal Shirts",
      priceINR: 7790,
      comparePriceINR: null,
      rating: 4.8,
      reviewCount: 15,
      popularity: 82,
      soldCount: 129,
      isNew: true,
      isBestSeller: false,
      badge: "NEW DROP",
      fit: "Boxy",
      colorName: "Silver Bone",
      colorKey: "Silver",
      inStock: true,
      stockQty: 12,
      createdAt: "2026-12-15",
      gsm: "195 GSM",
      material: "100% Japanese Compact Cotton Poplin",
      origin: "Bengaluru Atelier",
      care: "Dry clean or cold delicate wash.",
      description: "Monochrome contrast without leaving the ONYX spectrum. Soft silver-bone poplin with hidden horn-matte buttons and extended straight hem designed to anchor layered outfits.",
      sizes: ["S", "M", "L", "XL"],
      colors: [
        { name: "Silver Bone", hex: "#9E9E9E", image: "assets/images/shirt-silver-front.webp?v=2" },
        { name: "Obsidian Black", hex: "#141414", image: "assets/images/shirt-black-front.webp?v=2" }
      ],
      images: [
        "assets/images/shirt-silver-front.webp?v=2",
        "assets/images/detail-shirt-placket.webp?v=2",
        "assets/images/shirt-black-front.webp?v=2"
      ],
      tags: ["silver", "grey", "bone", "shirt", "overshirt", "minimal", "poplin", "boxy", "layering"],
      reviews: [
        { author: "Riya S.", city: "Mumbai", rating: 5, date: "19 Dec 2026", verified: true, text: "Looks incredible worn oversized over black tailored trousers." }
      ]
    },
    {
      id: "onyx-012",
      slug: "vector-pintuck-jogger-slate",
      name: "Vector Jogger — Slate Charcoal",
      category: "Joggers",
      priceINR: 7190,
      comparePriceINR: null,
      rating: 4.7,
      reviewCount: 16,
      popularity: 79,
      soldCount: 145,
      isNew: false,
      isBestSeller: false,
      badge: "CORE",
      fit: "Tailored",
      colorName: "Slate Charcoal",
      colorKey: "Slate",
      inStock: true,
      stockQty: 16,
      createdAt: "2026-11-28",
      gsm: "410 GSM",
      material: "72% Organic Cotton, 28% Fine Merino Wool",
      origin: "Mumbai Atelier",
      care: "Gentle cold wash. Reshape cuff while damp.",
      description: "Slate charcoal edition of our flagship pintuck jogger. Tonal stitching, deep welt pockets, and heavy rib cuffs engineered to hold structure all day.",
      sizes: ["S", "M", "L", "XL"],
      colors: [
        { name: "Slate Charcoal", hex: "#5A5A5C", image: "assets/images/joggers-slate-front.webp?v=2" },
        { name: "Obsidian Black", hex: "#141414", image: "assets/images/joggers-black-front.webp?v=2" }
      ],
      images: [
        "assets/images/joggers-slate-front.webp?v=2",
        "assets/images/detail-jogger-aglet.webp?v=2",
        "assets/images/joggers-black-front.webp?v=2"
      ],
      tags: ["slate", "charcoal", "grey", "joggers", "pants", "trousers", "tailored", "minimal", "lounge"],
      reviews: [
        { author: "Pranav K.", city: "Bengaluru", rating: 5, date: "03 Dec 2026", verified: true, text: "Subtle tonal break from all-black hoodies. Super comfortable flight pants." }
      ]
    },
    {
      id: "onyx-013",
      slug: "eclipse-heavy-tee-graphite",
      name: "Eclipse Heavy Tee — Graphite",
      category: "Oversized T-Shirts",
      priceINR: 4490,
      comparePriceINR: 5490,
      rating: 4.8,
      reviewCount: 29,
      popularity: 86,
      soldCount: 241,
      isNew: false,
      isBestSeller: false,
      badge: "ARCHIVE -18%",
      fit: "Boxy",
      colorName: "Graphite",
      colorKey: "Slate",
      inStock: true,
      stockQty: 21,
      createdAt: "2026-10-29",
      gsm: "300 GSM",
      material: "100% Compact Jersey Cotton",
      origin: "Bengaluru Atelier",
      care: "Cold wash inside out. Hang dry.",
      description: "Slightly cropped boxy silhouette in deep brushed graphite. Clean blind-stitched sleeve hems and reinforced shoulder tape for longevity across seasons.",
      sizes: ["XS", "S", "M", "L", "XL"],
      colors: [{ name: "Graphite", hex: "#686868", image: "assets/images/tee-graphite-front.webp?v=2" }],
      images: [
        "assets/images/tee-graphite-front.webp?v=2",
        "assets/images/detail-tee-drape.webp?v=2",
        "assets/images/tee-black-back.webp?v=2"
      ],
      tags: ["graphite", "grey", "tee", "tshirt", "t-shirt", "boxy", "discount", "sale", "cotton", "under 5000"],
      reviews: [
        { author: "Samar L.", city: "Chennai", rating: 5, date: "25 Nov 2026", verified: true, text: "Cropped proportions hit right at the belt line. Clean silhouette." }
      ]
    },
    {
      id: "onyx-014",
      slug: "monolith-campaign-hoodie-limited",
      name: "Monolith Campaign Hoodie",
      category: "Premium Hoodies",
      priceINR: 11490,
      comparePriceINR: null,
      rating: 5.0,
      reviewCount: 11,
      popularity: 93,
      soldCount: 74,
      isNew: true,
      isBestSeller: false,
      badge: "NUMBERED 01/100",
      fit: "Oversized",
      colorName: "Obsidian Black",
      colorKey: "Black",
      inStock: false,
      stockQty: 0,
      createdAt: "2026-12-20",
      gsm: "580 GSM",
      material: "Organic Heavy Loopback Fleece — Carbon Dyed",
      origin: "Numbered Edition · Mumbai Atelier",
      care: "Dry clean recommended to preserve carbon matte finish.",
      description: "Our heaviest garment ever engineered at 580 GSM. Individually numbered woven interior plate, exaggerated brutalist drape, and architectural matte carbon dye.",
      sizes: ["S", "M", "L", "XL"],
      colors: [{ name: "Obsidian Black", hex: "#0E0E0E", image: "assets/images/lookbook-monolith.webp?v=2" }],
      images: [
        "assets/images/lookbook-monolith.webp?v=2",
        "assets/images/hoodie-black-front.webp?v=2",
        "assets/images/detail-hoodie-fleece.webp?v=2"
      ],
      tags: ["black", "hoodie", "limited", "numbered", "archive", "580", "heavyweight", "oversized", "runway"],
      reviews: [
        { author: "Ishan M.", city: "Mumbai", rating: 5, date: "21 Dec 2026", verified: true, text: "Feels like wearable sculpture. Hope restock comes soon." }
      ]
    }
  ],

  sizeGuide: {
    cm: [
      { size: "XS", chest: "110", length: "67", shoulder: "52", sleeve: "22" },
      { size: "S",  chest: "116", length: "69", shoulder: "54", sleeve: "23" },
      { size: "M",  chest: "122", length: "72", shoulder: "56", sleeve: "24" },
      { size: "L",  chest: "128", length: "74", shoulder: "58", sleeve: "25" },
      { size: "XL", chest: "134", length: "76", shoulder: "60", sleeve: "26" },
      { size: "XXL",chest: "140", length: "78", shoulder: "62", sleeve: "27" }
    ],
    in: [
      { size: "XS", chest: "43.3", length: "26.4", shoulder: "20.5", sleeve: "8.7" },
      { size: "S",  chest: "45.7", length: "27.2", shoulder: "21.3", sleeve: "9.1" },
      { size: "M",  chest: "48.0", length: "28.3", shoulder: "22.0", sleeve: "9.4" },
      { size: "L",  chest: "50.4", length: "29.1", shoulder: "22.8", sleeve: "9.8" },
      { size: "XL", chest: "52.8", length: "29.9", shoulder: "23.6", sleeve: "10.2" },
      { size: "XXL",chest: "55.1", length: "30.7", shoulder: "24.4", sleeve: "10.6" }
    ]
  },

  journal: [
    {
      id: "architecture-of-320-gsm",
      category: "Fashion Stories",
      date: "20 Dec 2026",
      readTime: "4 min read",
      title: "The Architecture of 320 GSM",
      excerpt: "Why fabric weight, collar tension, and matte pigment dyeing redefine the humble black t-shirt.",
      image: "assets/images/editorial-fleece.webp?v=2",
      body: [
        "Most t-shirts are designed to be replaced every season. At ONYX, we approached the garment as industrial designers — stripping back branding, graphics, and excess stitching until only proportion and textile density remained.",
        "Our 320 GSM long-staple cotton jersey holds its geometric drape away from the body rather than clinging. Paired with a 28mm mock-rib collar reinforced with recovery yarn, the neckline sits flat wash after wash.",
        "Rather than optical brighteners or glossy mercerized coatings, every roll undergoes a slow matte enzyme wash. Under soft gallery light or evening street lamps, the surface absorbs glare and reads quietly expensive."
      ]
    },
    {
      id: "quiet-silhouette-collection-04",
      category: "Announcements",
      date: "14 Dec 2026",
      readTime: "3 min read",
      title: "Collection 04: Quiet Monolith",
      excerpt: "Photographed inside monolithic raw concrete halls, our latest seasonal capsule narrows the palette to four calibrated shades.",
      image: "assets/images/editorial-arch.webp?v=2",
      body: [
        "Collection 04 rejects visual clutter entirely. Across fourteen numbered silhouettes, every shade sits between pure matte obsidian (#0B0B0B) and brushed titanium silver (#B8B8B8).",
        "The highlight of the release is the Apex Double-Hood Pullover in 520 GSM loopback fleece — eliminating drawstrings entirely so the hood frames the profile cleanly like sculpted drapery.",
        "Available online globally with insured dispatch through Shiprocket, Blue Dart, Delhivery, and international air courier partners."
      ]
    },
    {
      id: "titanium-and-calfskin",
      category: "Style Guides",
      date: "06 Dec 2026",
      readTime: "5 min read",
      title: "Titanium, Basalt & Full-Grain Leather",
      excerpt: "Material discipline across hardware: pairing solid Grade 5 titanium links with soft Italian calfskin.",
      image: "assets/images/editorial-craft.webp?v=2",
      body: [
        "Accessories should anchor an outfit quietly instead of competing for attention. Our leather goods start with unsplit full-grain hides dyed matte through the core so edges patina naturally instead of flaking.",
        "All drawcord aglets, cap clasps, bag zippers, and jewelry links are brushed in a single directional pass to mirror satin-finished titanium hardware."
      ]
    },
    {
      id: "building-a-monochrome-wardrobe",
      category: "Style Guides",
      date: "27 Nov 2026",
      readTime: "4 min read",
      title: "Building a High-Utility Monochrome Uniform",
      excerpt: "Four foundational pieces that layer seamlessly from studio mornings to late-night gallery openings.",
      image: "assets/images/editorial-tailoring.webp?v=2",
      body: [
        "When every garment shares a disciplined tonal value, contrast shifts from color to texture: dense loopback fleece over crisp Japanese poplin, permanent pintuck jersey grounded by smooth matte leather.",
        "Start with one Monolith 320 Tee, the Vector Pintuck Jogger with titanium aglets, the Linear Overshirt for architectural structure, and the Basalt Sling Bag to carry essentials cleanly."
      ]
    }
  ],

  faqs: [
    { q: "How should I choose my size?", a: "Oversized T-Shirts and Boxy Hoodies are intentionally cut generous across the shoulders. Take your true size for the intended editorial drape, or size down once for a closer tailored fit. Check the interactive cm/in Size Guide on every product page." },
    { q: "Which payment methods do you accept?", a: "We support UPI, PhonePe, Google Pay, Paytm, Razorpay, Cashfree, Visa, Mastercard, American Express, Stripe, PayPal, Apple Pay (supported devices), and Google Pay International — all protected with SSL encryption." },
    { q: "Which couriers deliver my order?", a: "Domestic orders ship via Shiprocket, Delhivery, Blue Dart, DTDC, Xpressbees, India Post, and EasyShip. Most metro cities arrive in 2–4 business days." },
    { q: "What is your return & exchange policy?", a: "Unworn pieces with original woven tags may be exchanged or returned within 14 days of delivery. Initiate directly from your ONYX Account → Returns tab." },
    { q: "Do you offer luxury gift packaging?", a: "Yes. Add a custom Gift Note in your shopping bag drawer. Orders ship in matte obsidian archival boxes wrapped in acid-free tissue." }
  ],

  couriers: [
    { id: "bluedart", name: "Blue Dart Air Express", eta: "2–3 business days", feeINR: 0, note: "Complimentary over ₹7,500" },
    { id: "delhivery", name: "Delhivery Priority", eta: "3–4 business days", feeINR: 0, note: "Real-time WhatsApp tracking" },
    { id: "shiprocket", name: "Shiprocket Select", eta: "2–5 business days", feeINR: 0, note: "Smart multi-carrier routing" },
    { id: "dtdc", name: "DTDC Express", eta: "3–5 business days", feeINR: 150, note: "Wide tier-2/3 coverage" },
    { id: "xpressbees", name: "Xpressbees Surface", eta: "4–6 business days", feeINR: 0, note: "Eco-consolidated lane" },
    { id: "indiapost", name: "India Post Speed Post", eta: "5–7 business days", feeINR: 0, note: "19,000+ pincodes" },
    { id: "easyship", name: "EasyShip Global Air", eta: "5–9 business days", feeINR: 1450, note: "International duties preview" }
  ],

  paymentMethods: [
    { id: "upi", name: "UPI / PhonePe / GPay / Paytm", desc: "Instant zero-fee UPI settlement (ID / app redirect)", tags: ["UPI", "PhonePe", "GPay", "Paytm"] },
    { id: "razorpay", name: "Razorpay Checkout", desc: "Cards, Netbanking, UPI, Wallets & EMI", tags: ["Razorpay"] },
    { id: "cashfree", name: "Cashfree Payments", desc: "Instant bank & wallet gateway", tags: ["Cashfree"] },
    { id: "cards", name: "Credit / Debit Card", desc: "Visa, Mastercard, American Express", tags: ["VISA", "MC", "AMEX"] },
    { id: "stripe", name: "Stripe International", desc: "Global cards & multi-currency", tags: ["Stripe"] },
    { id: "paypal", name: "PayPal", desc: "Express buyer protection", tags: ["PayPal"] },
    { id: "applepay", name: "Apple Pay / GPay Int'l", desc: "Future-ready biometric express pay", tags: ["Apple Pay", "GPay Int'l"] },
    { id: "cod", name: "Cash on Delivery (India)", desc: "Pay at doorstep upon delivery verification", tags: ["COD"] }
  ],

  integrations: {
    ecommerce: [
      { name: "Shopify Storefront API", status: "Ready", detail: "Headless GraphQL sync" },
      { name: "WooCommerce REST v3", status: "Ready", detail: "Bi-directional inventory" },
      { name: "Custom Backend API", status: "Active", detail: "Node / Python / Go compatible" },
      { name: "REST & GraphQL Webhooks", status: "Ready", detail: "Order, stock & fulfillment events" }
    ],
    pod: [
      { name: "Qikink", region: "India", status: "Connected" },
      { name: "Printrove", region: "India", status: "Ready" },
      { name: "Blinkstore", region: "India", status: "Ready" },
      { name: "Quickin", region: "India", status: "Ready" },
      { name: "Printful", region: "Global", status: "Ready" },
      { name: "Printify", region: "Global", status: "Ready" },
      { name: "Gelato", region: "Global", status: "Ready" },
      { name: "CustomCat", region: "North America", status: "Ready" },
      { name: "TeeLaunch", region: "Global", status: "Ready" },
      { name: "Custom API Provider", region: "Any", status: "Extensible" }
    ],
    marketing: [
      "Email Marketing (Klaviyo / SES)",
      "SMS Automation (MSG91 / Twilio)",
      "WhatsApp Commerce Alerts",
      "Abandoned Cart Recovery",
      "Discount & Coupon Engine",
      "Digital Gift Cards",
      "Referral & Loyalty Ledger"
    ]
  },

  defaultCoupons: {
    "ONYX10": { type: "percent", value: 10, minINR: 0, label: "10% Private Welcome" },
    "ATELIER15": { type: "percent", value: 15, minINR: 12000, label: "15% off orders above ₹12,000" },
    "ARCHIVE": { type: "flat", value: 1500, minINR: 6000, label: "₹1,500 off Archive orders" }
  },

  policies: {
    payments: {
      title: "How & Where to Pay",
      sections: [
        ["Where Customers Pay", "All payments happen directly inside the encrypted 3-step Checkout flow on wearonyx.in: select a product → Add to Bag → click Proceed to Checkout → Step 1 Information → Step 2 Courier → Step 3 Payment."],
        ["Supported Indian & Global Methods", "UPI (PhonePe, Google Pay, Paytm, BHIM), Razorpay, Cashfree, Visa, Mastercard, American Express, Stripe, PayPal, Apple Pay / Google Pay International, and Cash on Delivery (COD) across India."],
        ["Current Storefront Mode", "This frontend currently runs in Demo/Sandbox Checkout mode so no real money is deducted during previews. Live transactions activate once your merchant Razorpay / Cashfree / Stripe API keys or business UPI gateway are connected to wearonyx.in."]
      ]
    },
    shipping: {
      title: "Shipping & Couriers",
      sections: [
        ["Domestic Dispatch", "Orders placed before 2:00 PM IST leave our Mumbai fulfillment atelier the same business day via Shiprocket, Blue Dart, Delhivery, DTDC, Xpressbees, or India Post."],
        ["Complimentary Shipping", "Orders totaling ₹7,500 or above qualify for complimentary insured express shipping across India."],
        ["International Delivery", "We ship worldwide via EasyShip Global Air with transparent tracking from dispatch to doorstep in 5–9 business days."]
      ]
    },
    returns: {
      title: "Returns & Exchanges",
      sections: [
        ["14-Day Window", "Items returned unworn, unwashed, with original woven tags and matte dust bag are eligible for exchange or full refund within 14 days."],
        ["Express Exchanges", "Size exchanges are prioritized immediately upon pickup confirmation from Blue Dart or Delhivery."]
      ]
    },
    privacy: {
      title: "Privacy Policy",
      sections: [
        ["Data Discipline", "ONYX stores only essential contact and order fulfillment information. In this interactive storefront demo, your bag, wishlist, account, and orders stay strictly in your browser's localStorage."],
        ["Marketing Preferences", "Newsletter, SMS, and WhatsApp preferences can be paused or revoked with a single click anytime."]
      ]
    },
    terms: {
      title: "Terms of Service",
      sections: [
        ["Pricing & Availability", "Limited numbered drops are allocated strictly in order of confirmed checkout. Prices displayed include applicable GST estimates inside the bag calculator."],
        ["Intellectual Property", "All silhouettes, photography, and ONYX monograms are proprietary design assets."]
      ]
    },
    security: {
      title: "Security & Compliance",
      sections: [
        ["Encrypted Transactions", "Production deployments run under strict TLS 1.3 SSL, PCI-DSS tokenized gateways (Razorpay, Cashfree, Stripe, PayPal), CSRF protection, and bot/spam rate-limiting."],
        ["Accessibility & Core Web Vitals", "Built with semantic HTML5, keyboard-focus navigation, ARIA landmarks, lazy-loaded WebP photography, and GPU-accelerated transforms."]
      ]
    }
  },

  seedOrders: [
    {
      id: "ONX-2026-4812",
      date: "18 Dec 2026",
      status: "In Transit",
      courier: "Blue Dart Air Express",
      tracking: "BD884290112IN",
      totalINR: 13980,
      items: [
        { name: "Apex Double-Hood Pullover", size: "L", qty: 1, priceINR: 8990, image: "assets/images/hoodie-black-front.webp?v=2" },
        { name: "Monolith 320 Tee — Obsidian", size: "L", qty: 1, priceINR: 4990, image: "assets/images/tee-black-front.webp?v=2" }
      ]
    },
    {
      id: "ONX-2026-4507",
      date: "29 Nov 2026",
      status: "Delivered",
      courier: "Delhivery Priority",
      tracking: "DL721904481IN",
      totalINR: 6990,
      items: [
        { name: "Vector Pintuck Jogger", size: "M", qty: 1, priceINR: 6990, image: "assets/images/joggers-black-front.webp?v=2" }
      ]
    }
  ],

  seedCustomers: [
    { name: "Aarav Kapoor", email: "aarav.k@onyx-client.in", city: "Mumbai", orders: 6, spentINR: 54200, tier: "Noir VIP" },
    { name: "Zoya Khanna", email: "zoya.k@onyx-client.in", city: "Hyderabad", orders: 4, spentINR: 38400, tier: "Obsidian" },
    { name: "Kabir Nair", email: "kabir.n@onyx-client.in", city: "Bengaluru", orders: 3, spentINR: 26970, tier: "Obsidian" },
    { name: "Rohan Sharma", email: "rohan.s@onyx-client.in", city: "New Delhi", orders: 2, spentINR: 15980, tier: "Member" }
  ],

  seedReturns: [
    { id: "RET-904", orderId: "ONX-2026-4410", item: "Linear Poplin Overshirt (XL → L)", reason: "Size Exchange", status: "Approved" },
    { id: "RET-889", orderId: "ONX-2026-4302", item: "Eclipse Heavy Tee (M)", reason: "Color Preference", status: "Picked Up" }
  ],

  salesMonthlyINR: [
    { month: "Jul", value: 420000 },
    { month: "Aug", value: 510000 },
    { month: "Sep", value: 640000 },
    { month: "Oct", value: 780000 },
    { month: "Nov", value: 1120000 },
    { month: "Dec", value: 1460000 }
  ]
};
