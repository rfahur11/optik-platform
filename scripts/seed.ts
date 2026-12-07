import { and, eq } from "drizzle-orm";
import { db, pool } from "../src/db";
import {
  tenants,
  branches,
  users,
  products,
  frameSpecs,
  contactLensSpecs,
  productVariants,
  branchInventory,
  lensPackages,
  lensCoatings,
  prescriptions,
  orders,
  orderItems,
  payments,
  labJobs,
} from "../src/db/schema";

async function main() {
  await db
    .insert(tenants)
    .values({
      slug: "optik-nusantara",
      name: "Optik Nusantara",
      themeConfig: {
        brandPrimary: "#133C2D",
        brandAccent: "#14532D",
        surfaceBg: "#FAF8F5",
      },
      commerceConfig: {
        currency: "IDR",
        taxRate: 0.11,
        taxInclusive: true,
        rxExpiryMonths: 24,
        defaultLocale: "id",
        bankAccounts: [
          {
            bank: "BCA",
            accountNumber: "1234567890",
            accountName: "PT Optik Nusantara",
          },
          {
            bank: "Mandiri",
            accountNumber: "1300098765432",
            accountName: "PT Optik Nusantara",
          },
        ],
      },
      paymentProvider: "manual",
      shippingProvider: "pickup_only",
    })
    .onConflictDoUpdate({
      target: tenants.slug,
      set: {
        themeConfig: {
          brandPrimary: "#133C2D",
          brandAccent: "#14532D",
          surfaceBg: "#FAF8F5",
        },
      },
    });

  const [tenant] = await db
    .select()
    .from(tenants)
    .where(eq(tenants.slug, "optik-nusantara"))
    .limit(1);

  if (!tenant) throw new Error("SEED_TENANT_FAILED");

  const branchSeed = [
    {
      tenantId: tenant.id,
      code: "JKT-PUSAT",
      name: "Cabang Jakarta Pusat (Lab Utama)",
      address: { city: "Jakarta Pusat", street: "Jl. M.H. Thamrin No. 10" },
      isFulfillmentHub: true,
      supportsPickup: true,
      supportsEyeExam: true,
    },
    {
      tenantId: tenant.id,
      code: "BDG-DAGO",
      name: "Cabang Bandung Dago",
      address: { city: "Bandung", street: "Jl. Ir. H. Juanda No. 88" },
      isFulfillmentHub: false,
      supportsPickup: true,
      supportsEyeExam: true,
    },
  ];

  for (const b of branchSeed) {
    await db
      .insert(branches)
      .values(b)
      .onConflictDoNothing({ target: [branches.tenantId, branches.code] });
  }

  const allBranches = await db
    .select()
    .from(branches)
    .where(eq(branches.tenantId, tenant.id));
  const mainBranch = allBranches.find((b) => b.code === "JKT-PUSAT") ?? allBranches[0];

  const userSeed = [
    {
      tenantId: tenant.id,
      email: "admin@optiknusantara.test",
      username: "admin.optik",
      name: "Admin Optik",
      role: "tenant_admin" as const,
      assignedBranchId: mainBranch.id,
      emailVerified: true,
    },
    {
      tenantId: tenant.id,
      email: "optom@optiknusantara.test",
      username: "optom.rina",
      name: "Dr. Rina Optometris",
      role: "optometrist" as const,
      assignedBranchId: mainBranch.id,
      emailVerified: true,
    },
    {
      tenantId: tenant.id,
      email: "lab@optiknusantara.test",
      username: "lab.dimas",
      name: "Dimas Teknisi Lab",
      role: "lab_staff" as const,
      assignedBranchId: mainBranch.id,
      emailVerified: true,
    },
    {
      tenantId: tenant.id,
      email: "staff@optiknusantara.test",
      username: "staff.sari",
      name: "Sari Front Desk",
      role: "branch_staff" as const,
      assignedBranchId: mainBranch.id,
      emailVerified: true,
    },
    {
      tenantId: tenant.id,
      email: "customer@optiknusantara.test",
      username: null,
      name: "Budi Santoso",
      phone: "081234567890",
      role: "customer" as const,
      assignedBranchId: null,
      emailVerified: true,
    },
  ];

  for (const u of userSeed) {
    await db
      .insert(users)
      .values(u)
      .onConflictDoUpdate({
        target: [users.tenantId, users.email],
        set: { username: u.username, phone: u.phone ?? null, role: u.role },
      });
  }

  const [customerUser] = await db
    .select()
    .from(users)
    .where(and(eq(users.tenantId, tenant.id), eq(users.email, "customer@optiknusantara.test")))
    .limit(1);

  const framesSeed = [
    {
      slug: "kencana-acetate-round",
      name: "Kencana Acetate Round",
      brand: "Nusantara Studio",
      description: "Frame asetat ringan dengan engsel pegas ergonomis.",
      basePriceMinor: 650000,
      material: "acetate",
      shape: "round",
      rimType: "full_rim" as const,
      gender: "unisex",
      faceShapes: ["square", "heart", "oval"],
      lensWidthMm: 49,
      bridgeWidthMm: 20,
      templeLengthMm: 142,
      lensHeightMm: 42,
      totalWidthMm: 135,
      sku: "KNC-BLK-49",
      colorName: "Matte Obsidian",
      colorHex: "#1C2420",
    },
    {
      slug: "menteng-titanium-square",
      name: "Menteng Titanium Square",
      brand: "Garuda Optics",
      description: "Titanium ultra-ringan tahan korosi untuk pemakaian seharian.",
      basePriceMinor: 1150000,
      material: "titanium",
      shape: "square",
      rimType: "full_rim" as const,
      gender: "men",
      faceShapes: ["round", "oval"],
      lensWidthMm: 53,
      bridgeWidthMm: 18,
      templeLengthMm: 145,
      lensHeightMm: 39,
      totalWidthMm: 140,
      sku: "MNT-TIT-53",
      colorName: "Brushed Gunmetal",
      colorHex: "#374151",
    },
    {
      slug: "senopati-aviator-gold",
      name: "Senopati Aviator Gold",
      brand: "Garuda Optics",
      description: "Siluet aviator klasik dengan nose-pad silikon lembut.",
      basePriceMinor: 980000,
      material: "titanium",
      shape: "aviator",
      rimType: "semi_rimless" as const,
      gender: "unisex",
      faceShapes: ["oval", "square"],
      lensWidthMm: 55,
      bridgeWidthMm: 17,
      templeLengthMm: 145,
      lensHeightMm: 44,
      totalWidthMm: 142,
      sku: "SNP-GLD-55",
      colorName: "Warm Champagne Gold",
      colorHex: "#B45309",
    },
    {
      slug: "dago-rimless-minimal",
      name: "Dago Rimless Minimal",
      brand: "Nusantara Studio",
      description: "Bingkai tanpa tepi ultra-bersih untuk tampilan profesional.",
      basePriceMinor: 1290000,
      material: "titanium",
      shape: "square",
      rimType: "rimless" as const,
      gender: "unisex",
      faceShapes: ["oval", "heart"],
      lensWidthMm: 51,
      bridgeWidthMm: 18,
      templeLengthMm: 142,
      lensHeightMm: 34,
      totalWidthMm: 136,
      sku: "DGO-RML-51",
      colorName: "Forest Titanium",
      colorHex: "#14532D",
    },
    {
      slug: "ubud-cat-eye-amber",
      name: "Ubud Cat-Eye Amber",
      brand: "Nusantara Studio",
      description: "Asetat tortoise hangat dengan lengkungan cat-eye elegan.",
      basePriceMinor: 780000,
      material: "acetate",
      shape: "round",
      rimType: "full_rim" as const,
      gender: "women",
      faceShapes: ["square", "diamond"],
      lensWidthMm: 50,
      bridgeWidthMm: 19,
      templeLengthMm: 140,
      lensHeightMm: 41,
      totalWidthMm: 135,
      sku: "UBD-AMB-50",
      colorName: "Warm Tortoise",
      colorHex: "#78350F",
    },
  ];

  let firstVariantId: string | null = null;

  for (const f of framesSeed) {
    await db
      .insert(products)
      .values({
        tenantId: tenant.id,
        category: "eyeglasses",
        slug: f.slug,
        name: f.name,
        brand: f.brand,
        description: f.description,
        basePriceMinor: f.basePriceMinor,
        isActive: true,
      })
      .onConflictDoNothing({ target: [products.tenantId, products.slug] });

    const [prod] = await db
      .select()
      .from(products)
      .where(and(eq(products.tenantId, tenant.id), eq(products.slug, f.slug)))
      .limit(1);

    if (!prod) continue;

    await db
      .insert(frameSpecs)
      .values({
        productId: prod.id,
        material: f.material,
        shape: f.shape,
        rimType: f.rimType,
        gender: f.gender,
        faceShapes: f.faceShapes,
        lensWidthMm: f.lensWidthMm,
        bridgeWidthMm: f.bridgeWidthMm,
        templeLengthMm: f.templeLengthMm,
        lensHeightMm: f.lensHeightMm,
        totalWidthMm: f.totalWidthMm,
        rxCapable: true,
      })
      .onConflictDoNothing({ target: frameSpecs.productId });

    const existingVars = await db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, prod.id))
      .limit(1);

    let variant = existingVars[0];
    if (!variant) {
      [variant] = await db
        .insert(productVariants)
        .values({
          productId: prod.id,
          sku: f.sku,
          colorName: f.colorName,
          colorHex: f.colorHex,
          priceDeltaMinor: 0,
          images: [`/images/frames/${f.slug}.webp`],
        })
        .returning();
    }

    if (!firstVariantId) firstVariantId = variant.id;

    for (const b of allBranches) {
      await db
        .insert(branchInventory)
        .values({
          tenantId: tenant.id,
          branchId: b.id,
          variantId: variant.id,
          qtyOnHand: b.code === "JKT-PUSAT" ? 15 : 8,
          qtyReserved: 0,
        })
        .onConflictDoNothing({
          target: [branchInventory.branchId, branchInventory.variantId],
        });
    }
  }

  // Contact lens demo product
  await db
    .insert(products)
    .values({
      tenantId: tenant.id,
      category: "contact_lens",
      slug: "nusantara-hydro-daily-30",
      name: "Nusantara Hydro Daily (30 Lenses)",
      brand: "Nusantara Care",
      description: "Lensa kontak harian beroksigen tinggi dengan kelembapan sepanjang hari.",
      basePriceMinor: 320000,
      isActive: true,
    })
    .onConflictDoNothing({ target: [products.tenantId, products.slug] });

  const [clProd] = await db
    .select()
    .from(products)
    .where(and(eq(products.tenantId, tenant.id), eq(products.slug, "nusantara-hydro-daily-30")))
    .limit(1);

  if (clProd) {
    await db
      .insert(contactLensSpecs)
      .values({
        productId: clProd.id,
        wearSchedule: "daily",
        lensDesign: "spherical",
        packSize: 30,
        availableBc: ["8.5", "8.6"],
        availableDia: ["14.2"],
        sphRange: { min: -10, max: 4, step: 0.25 },
      })
      .onConflictDoNothing({ target: contactLensSpecs.productId });
  }

  // Lens packages & coatings (check existing count)
  const existingPkgs = await db
    .select()
    .from(lensPackages)
    .where(eq(lensPackages.tenantId, tenant.id));
  if (existingPkgs.length === 0) {
    await db.insert(lensPackages).values([
      {
        tenantId: tenant.id,
        name: "Standard Single Vision 1.56",
        lensType: "single_vision",
        refractiveIndex: "1.56",
        priceMinor: 250000,
        minSph: "-6.00",
        maxSph: "4.00",
        maxCyl: "2.00",
        minFrameHeightMm: 24,
        allowedRimTypes: ["full_rim", "semi_rimless"],
      },
      {
        tenantId: tenant.id,
        name: "Blue-Filter Comfort 1.60",
        lensType: "single_vision",
        refractiveIndex: "1.60",
        priceMinor: 490000,
        minSph: "-8.00",
        maxSph: "6.00",
        maxCyl: "3.00",
        minFrameHeightMm: 24,
        allowedRimTypes: ["full_rim", "semi_rimless", "rimless"],
      },
      {
        tenantId: tenant.id,
        name: "High-Index Thin 1.67",
        lensType: "single_vision",
        refractiveIndex: "1.67",
        priceMinor: 750000,
        minSph: "-12.00",
        maxSph: "8.00",
        maxCyl: "4.00",
        minFrameHeightMm: 24,
        allowedRimTypes: ["full_rim", "semi_rimless", "rimless"],
      },
      {
        tenantId: tenant.id,
        name: "Progressive Comfort 1.60",
        lensType: "progressive",
        refractiveIndex: "1.60",
        priceMinor: 1250000,
        minSph: "-8.00",
        maxSph: "6.00",
        maxCyl: "4.00",
        minFrameHeightMm: 30,
        allowedRimTypes: ["full_rim", "semi_rimless", "rimless"],
      },
    ]);
  }

  const existingCoatings = await db
    .select()
    .from(lensCoatings)
    .where(eq(lensCoatings.tenantId, tenant.id));
  if (existingCoatings.length === 0) {
    await db.insert(lensCoatings).values([
      {
        tenantId: tenant.id,
        code: "ANTI_REFLECTIVE",
        name: "Super Hydrophobic Anti-Reflektif",
        priceMinor: 120000,
        compatibleLensTypes: ["single_vision", "progressive", "bifocal", "reading"],
      },
      {
        tenantId: tenant.id,
        code: "BLUE_LIGHT",
        name: "Anti-Radiasi Blue Light",
        priceMinor: 150000,
        compatibleLensTypes: ["single_vision", "progressive", "bifocal", "reading"],
      },
      {
        tenantId: tenant.id,
        code: "PHOTOCHROMIC",
        name: "Photochromic (Berubah Gelap)",
        priceMinor: 350000,
        compatibleLensTypes: ["single_vision", "progressive"],
      },
    ]);
  }

  // Demo order + prescription + active LabJob for instant sales demo
  if (customerUser && firstVariantId) {
    const [existingOrder] = await db
      .select()
      .from(orders)
      .where(and(eq(orders.tenantId, tenant.id), eq(orders.orderNumber, "OPT-DEMO-1001")))
      .limit(1);

    if (!existingOrder) {
      const [rx] = await db
        .insert(prescriptions)
        .values({
          tenantId: tenant.id,
          userId: customerUser.id,
          label: "Resep Harian Budi",
          rxCategory: "eyeglasses",
          pdType: "single",
          singlePd: "63.0",
          odSph: "-1.50",
          odCyl: "-0.50",
          odAxis: 90,
          osSph: "-1.75",
          osCyl: "0.00",
          verificationStatus: "pending_review",
        })
        .returning();

      const [order] = await db
        .insert(orders)
        .values({
          tenantId: tenant.id,
          orderNumber: "OPT-DEMO-1001",
          userId: customerUser.id,
          fulfillmentBranchId: mainBranch.id,
          fulfillmentMethod: "branch_pickup",
          status: "awaiting_rx",
          paymentStatus: "paid",
          subtotalMinor: 900000,
          totalMinor: 900000,
          currency: "IDR",
          idempotencyKey: "seed-demo-opt-1001",
        })
        .returning();

      const [orderItem] = await db
        .insert(orderItems)
        .values({
          orderId: order.id,
          variantId: firstVariantId,
          prescriptionId: rx.id,
          rxVerificationStatus: "pending_review",
          qty: 1,
          unitPriceMinor: 900000,
          lineTotalMinor: 900000,
          frameSnapshot: {
            sku: "KNC-BLK-49",
            productName: "Kencana Acetate Round",
            colorName: "Matte Obsidian",
          },
          rxSnapshot: {
            od: { sph: -1.5, cyl: -0.5, axis: 90 },
            os: { sph: -1.75, cyl: 0, axis: null },
            pdType: "single",
            singlePd: 63,
          },
        })
        .returning();

      await db.insert(payments).values({
        orderId: order.id,
        provider: "manual_transfer",
        amountMinor: 900000,
        status: "paid",
      });

      await db.insert(labJobs).values({
        tenantId: tenant.id,
        orderId: order.id,
        orderItemId: orderItem.id,
        branchId: mainBranch.id,
        jobCode: "LAB-DEMO-01",
        stage: "queued",
      });
    }
  }

  console.log("Idempotent commercial seed completed for Optik Nusantara.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
