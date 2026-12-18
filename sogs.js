// Kde leží modely (SOG): od 17. 12. 2026 v Cloudflare R2 (bucket portfolio-data, EU), servíruje je Worker
// portfolio-data pod /splats/<soubor>. Dřív repa splats01–03 na GitHub Pages (zarchivovaná).
// Odkazy na modely se nemění (?content=<soubor>); viewery si cestu přeloží funkcí jgsSog().
// Seznam udržuje .claude/skills/splat-publish/scripts/sog-store.py
window.JGS_SOG_BASE = 'https://portfolio-data.intervideopro.workers.dev/splats/';
window.JGS_SOG = {
  "r2": [
    "Cendis_Budova_Vestec_4,2M_SH1_30k-iter.sog",
    "Cendis_Budova_Vestec_LowDensity_0,9M_SH1_30k-iter.sog",
    "Domy_nad_Vltavskym_udolim_2026-07-21_6-6M.sog",
    "Domy_nad_Vltavskym_udolim_2026-11-07_2M_low_dendisty.sog",
    "Domy_nad_Vltavskym_udolim_2026-11-07_4-5M.sog",
    "Domy_nad_Vltavskym_udolim_2026-11-07_6M_high_density.sog",
    "Domy_nad_Vltavskym_udolim_4,9M_SH1_30k-iter.sog",
    "Domy_nad_Vltavskym_udolim_LowDensity_1,0M_SH1_30k-iter.sog",
    "Garaz_Walk_3,0M_SH2_30k-iter.sog",
    "Garaz_Walk_B_3,0M_SH2_30k-iter.sog",
    "Garaz_Walk_C_6,0M_SH2_30k-iter.sog",
    "Halouny_Dum_4,5M_SH1_30k-iter.sog",
    "Halouny_Dum_LowDensity_0,9M_SH1_30k-iter.sog",
    "Hrbitov_Suchdol_4,0M_SH1_30k-iter.sog",
    "Hrbitov_Suchdol_LowDensity_0,8M_SH1_30k-iter.sog",
    "Hromady_Horomerice_4,5M_SH1_30k-iter.sog",
    "Hromady_Horomerice_LowDensity_0,9M_SH1_30k-iter.sog",
    "Kaple_30k_0,36Mgaus_JEN kaple.sog",
    "Kaple_30k_1,2M_gaus_CROP.sog",
    "Kaple_30k_1,9_Mgaus.sog",
    "Kaple_Suchdol-2026_11_07-GausSplat_4M_SH2_cz.sog",
    "Kaple_Suchdol_3,9M_SH1_30k-iter.sog",
    "Kaple_Suchdol_LowDensity_0,8M_SH1_30k-iter.sog",
    "Karel_Dum_4,4M_SH1_30k-iter.sog",
    "Karel_Dum_LowDensity_0,9M_SH1_30k-iter.sog",
    "Klecany_Stozar_BTS_4,3M_SH1_30k-iter.sog",
    "Klecany_Stozar_BTS_LowDensity_0,8M_SH1_30k-iter.sog",
    "Klekle2_4,3M_SH1_30k-iter.sog",
    "Klekle2_LowDensity_1,8M_SH1_30k-iter.sog",
    "Kostel_Levy_Hradec_319cam_4,6M_SH1_30k-iter.sog",
    "Kostel_Levy_Hradec_4,7M_30k-iter_clean.sog",
    "Kostel_Levy_Hradec_LowDensity_1,8M_SH1_30k-iter.sog",
    "Kostel_Levy_Hradec_Spirula_2,8M_SH1_30k-iter.sog",
    "Kostel_Levy_Hradec_Spirula_ROI_3,4M_SH3_30k-iter.sog",
    "Kostel_Levy_Hradec_Spirula_ROIkostel_2,2M_SH1_30k-iter.sog",
    "Liblice_3,3M_SH1_30k-iter.sog",
    "Liblice_LowDensity_0,7M_SH1_30k-iter.sog",
    "Rotunda_Budec_5,9M_SH1_30k-iter.sog",
    "Rotunda_Budec_LowDensity_1,8M_SH1_30k-iter.sog",
    "Stavba_Klecany11_4,2M_SH1_30k-iter.sog",
    "Stavba_Klecany11_LowDensity_0,8M_SH1_30k-iter.sog",
    "Stavba_Klecany13_3D_5,7M_SH1_30k-iter.sog",
    "Stavba_Klecany13_3D_LowDensity_1,0M_SH1_30k-iter.sog",
    "Stavba_Skola01_3D_5,5M_SH1_30k-iter.sog",
    "Stavba_Skola01_3D_LowDensity_0,9M_SH1_15k-iter.sog",
    "Stavba_Skola03_3D_5,5M_SH1_30k-iter.sog",
    "Stavba_Skola03_3D_LowDensity_0,9M_SH1_15k-iter.sog",
    "Stavba_Skola04_3D_5,2M_SH1_30k-iter.sog",
    "Stavba_Skola04_3D_LowDensity_0,9M_SH1_15k-iter.sog",
    "Stavba_Skola05_3D_5,3M_SH1_30k-iter.sog",
    "Stavba_Skola05_3D_LowDensity_0,9M_SH1_15k-iter.sog",
    "Stavba_Skola06_3D_5,4M_SH1_30k-iter.sog",
    "Stavba_Skola06_3D_LowDensity_1,0M_SH1_15k-iter.sog",
    "Stavba_Skola12_3D_4,8M_SH1_30k-iter.sog",
    "Stavba_Skola12_3D_LowDensity_0,8M_SH1_30k-iter.sog",
    "Stavba_Skola_4,0M_SH1_30k-iter.sog",
    "Stavba_Skola_LowDensity_0,8M_SH1_30k-iter.sog",
    "Stozar_BTS_Zlatniky_3,5M_SH1_30k-iter.sog",
    "Stozar_BTS_Zlatniky_LowDensity_0,8M_SH1_30k-iter.sog",
    "Vysilac_BTS_3,5M_SH1_30k-iter.sog",
    "Vysilac_BTS_LowDensity_0,9M_SH1_30k-iter.sog",
    "Vysilac_Klecany_Dolni_Kasarna_2,8M_SH1_30k-iter.sog",
    "Vysilac_Klecany_Dolni_Kasarna_LowDensity_0,6M_SH1_30k-iter.sog"
  ]
};
window.jgsSog = url => {
  try {
    const u = new URL(url, location.href), name = decodeURIComponent(u.pathname.split('/').pop());
    if (u.origin !== location.origin && u.hostname !== 'jongold83.github.io') return url;
    const known = Object.values(window.JGS_SOG).some(l => l.includes(name));
    return known ? window.JGS_SOG_BASE + encodeURIComponent(name) : url;
  } catch (e) { return url; }
};
