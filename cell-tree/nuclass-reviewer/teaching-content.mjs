// Teaching descriptions refer to the cell type in general, independent of any slide prediction.
export const teachingSources = {
  tissues: {
    title: 'Duke Histology · Epithelial and connective tissues',
    url: 'https://histology.oit.duke.edu/DPT/BasicTissues1/EpithCT.html',
  },
  blood: {
    title: 'OpenStax Anatomy & Physiology · Leukocytes',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/18-4-leukocytes-and-platelets',
  },
  lymph: {
    title: 'University of Leeds Histology · Lymph nodes',
    url: 'https://histology.leeds.ac.uk/home/lymphoid/lymphnodes/',
  },
  breast: {
    title: 'Thi et al. · Human breast cell types',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11459906/',
  },
  tregs: {
    title: 'Clarke et al. · Human regulatory T cells',
    url: 'https://pubmed.ncbi.nlm.nih.gov/17205133/',
  },
  dc: {
    title: 'Summers et al. · Human tonsil dendritic cells',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1850402/',
  },
  vessels: {
    title: 'University of Utah WebPath · Cardiovascular histology',
    url: 'https://webpath.med.utah.edu/HISTHTML/NORMAL/NORMAL08.html',
  },
  myofibroblasts: {
    title: 'Skalli et al. · Myofibroblasts in human tissue',
    url: 'https://pubmed.ncbi.nlm.nih.gov/2644484/',
  },
  lymphatics: {
    title: 'Lokmic et al. · Human lymphatic endothelial cells',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4652192/',
  },
  respiratory: {
    title: 'Duke Histology · Respiratory system',
    url: 'https://histology.oit.duke.edu/MBS/Videos/Histo/Histo03-Respiratory/Respiratory_System_NOTES_2015.pdf',
  },
  skin: {
    title: 'University of Utah WebPath · Skin histology',
    url: 'https://webpath.med.utah.edu/HISTHTML/NORMAL/NORMAL06.html',
  },
  melanoma: {
    title: 'National Cancer Institute · Melanoma',
    url: 'https://www.cancer.gov/publications/dictionaries/cancer-terms/def/melanoma',
  },
  glands: {
    title: 'Duke Histology · Salivary glands, pancreas and liver',
    url: 'https://histology.oit.duke.edu/MBS/SysSci/SS-GIglands/SS-GIglands.html',
  },
  gut: {
    title: 'Duke Histology · Gastrointestinal tract',
    url: 'https://histology.oit.duke.edu/MBS/SysSci/SS-GItract/SS-GItract.html',
  },
  kidney: {
    title: 'Duke Histology · Urinary system',
    url: 'https://histology.oit.duke.edu/MBS/SysSci/SS-Urinary/SS-Urinary.html',
  },
  ovary: {
    title: 'Atlas of Human Histology · Ovary',
    url: 'https://histologyguide.org/slideview/MH-160a-ovary/18-slide-1.html',
  },
  meninges: {
    title: 'Kearns et al. · Human leptomeninges atlas',
    url: 'https://www.nature.com/articles/s41467-023-42825-y',
  },
  neural: {
    title: 'Duke Histology · Central nervous system',
    url: 'https://histology.oit.duke.edu/NormalBody/CNS/CNS.html',
  },
  peripheralNerves: {
    title: 'Duke Pathology · Peripheral nerve and ganglion',
    url: 'https://pathology.oit.duke.edu/PATHOL725/nerve/nerve-annotated.html',
  },
  meningioma: {
    title: 'Duke Pathology · Central nervous system tumors',
    url: 'https://pathology.oit.duke.edu/siteParts/avaps/04.26.1_CNS_Tumors_finalch.V1.pdf',
  },
  glioma: {
    title: 'Louis et al. · WHO CNS tumor classification',
    url: 'https://academic.oup.com/neuro-oncology/article/23/8/1231/6311214',
  },
  microglia: {
    title: 'Swanson et al. · Microglia in human cortex',
    url: 'https://www.nature.com/articles/s41598-020-68086-z',
  },
  progenitors: {
    title: 'Polioudakis et al. · Developing human cortex',
    url: 'https://pubmed.ncbi.nlm.nih.gov/31303374/',
  },
  opc: {
    title: 'Huang et al. · Human oligodendrocyte precursors',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7415734/',
  },
  tls: {
    title: 'Siliņa et al. · TLS maturation in lung cancer',
    url: 'https://pubmed.ncbi.nlm.nih.gov/29279354/',
  },
  tlsComposition: {
    title: 'Le Rochais et al. · Cellular organization across TLS stages',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10151544/',
  },
};

const note = (clues, location, source) => ({ clues, location, source });

export const cellTeaching = {
  Carcinoma_or_other_epithelial: note(
    'Look for cohesive nests, sheets or gland-like groups. NuClass combines generic epithelium and carcinoma in this category. It includes benign and malignant possibilities.',
    'Epithelial linings and glands, or epithelial tumor nests in the surrounding tissue.',
    'tissues',
  ),
  Myoepithelial: note(
    'Contractile epithelial cells can look flattened or spindle-shaped. Their position at the outer edge of a gland is a stronger clue than nuclear shape alone.',
    'Between luminal cells and the basement membrane of breast, salivary and sweat glands.',
    'breast',
  ),
  CD4_T: note(
    'Helper T cells coordinate immune responses. They usually look like small lymphocytes with dark, round nuclei and scant cytoplasm. CD4 phenotype requires marker evidence.',
    'Lymph-node T-cell zones, blood and inflamed tissue, including around some tumors.',
    'lymph',
  ),
  CD8_T: note(
    'Cytotoxic T cells can kill target cells. Small dark nuclei and scant cytoplasm overlap with other lymphocytes on H&E. CD8 phenotype requires marker evidence.',
    'Blood and lymphoid tissue, and sometimes within epithelial or tumor nests.',
    'lymph',
  ),
  Treg: note(
    'Regulatory T cells help restrain immune activation. They resemble other small T cells on H&E. Phenotyping typically uses markers such as FOXP3 with T-cell markers.',
    'Lymphoid tissue and some chronically inflamed or tumor-associated immune niches.',
    'tregs',
  ),
  B: note(
    'Resting B cells often have condensed round nuclei and a thin rim of cytoplasm. Follicular architecture gives a clue to location. B-cell markers identify individual cells.',
    'Lymphoid follicles, blood and B-cell zones of organized tertiary lymphoid structures.',
    'lymph',
  ),
  NK: note(
    'Natural killer cells are innate cytotoxic lymphocytes. Some have a granular appearance in blood preparations. In tissue, marker evidence distinguishes them from other lymphocytes.',
    'Blood, spleen and subsets of immune infiltrates in peripheral tissues.',
    'blood',
  ),
  Macrophage: note(
    'Phagocytic cells often have abundant pale or foamy cytoplasm and an oval or indented nucleus. Pigment or ingested debris may be visible.',
    'Alveolar airspaces, lymph-node sinuses and tissue near injury, inflammation or tumors.',
    'respiratory',
  ),
  DC: note(
    'Dendritic cells present antigens to T cells. They may have irregular outlines with fine processes, which can be difficult to see on H&E. Subtyping uses a marker panel.',
    'Epithelial barriers and connective tissue, including T-cell-rich areas of lymphoid organs.',
    'dc',
  ),
  Neutrophil: note(
    'Look for a segmented dark nucleus with thin bridges between lobes and lightly granular cytoplasm. The plane of section may show only part of the nucleus.',
    'Blood vessels and sites of acute inflammation, especially within exudates.',
    'blood',
  ),
  Mast: note(
    'Tissue-resident immune cells with a round or oval nucleus and granular cytoplasm. Granules can be subtle on H&E and are clearer with a mast-cell stain.',
    'Connective tissue near vessels and beneath epithelial surfaces, including airway mucosa and skin.',
    'tissues',
  ),
  Endothelial: note(
    'Look for thin, elongated nuclei tracing the inner edge of a vessel. Red blood cells in the lumen support a blood-vessel interpretation.',
    'The inner lining of arteries, veins and capillaries, including capillaries in alveolar walls.',
    'vessels',
  ),
  Myofibroblast: note(
    'These contractile stromal cells often have plump spindle profiles in collagen-rich tissue. H&E morphology overlaps with fibroblasts and smooth muscle.',
    'Granulation tissue, healing scars and some fibrotic or tumor-associated stroma.',
    'myofibroblasts',
  ),
  Fibroblast: note(
    'Matrix-producing stromal cells often have slender spindle nuclei and inconspicuous cytoplasm between pink collagen bundles. Active cells can look plumper.',
    'Connective tissue between glands and vessels, around tumors and beneath epithelial linings.',
    'tissues',
  ),
  Melanoma: note(
    'Malignant melanocytic cells can be epithelioid or spindle-shaped, sometimes with large nucleoli or brown melanin. Pigment varies and identification requires tissue context.',
    'Usually skin, with less common primary sites in the eye or mucosa. Metastases may occur in other organs.',
    'melanoma',
  ),
  Plasma: note(
    'Antibody-secreting cells often show an eccentric nucleus, coarse clock-face chromatin and blue cytoplasm with a pale zone beside the nucleus.',
    'Lymph-node medullary cords, mucosal connective tissue and sites of chronic inflammation.',
    'tissues',
  ),
  Monocyte: note(
    'Circulating myeloid cells often have a folded or kidney-shaped nucleus and more pale cytoplasm than a small lymphocyte. Tissue profiles may overlap with macrophages.',
    'Mainly blood and, after recruitment, inflamed tissue.',
    'blood',
  ),
  Microglia: note(
    'Resident immune cells of the central nervous system. Branching processes and diverse shapes are best seen with microglial markers, such as IBA1 in an appropriate panel.',
    'Brain and spinal cord parenchyma, including gray and white matter.',
    'microglia',
  ),
  pDC: note(
    'Plasmacytoid dendritic cells can look like round lymphoid or plasma-like cells. A marker panel that includes CD123 helps distinguish them from look-alikes.',
    'Blood and lymphoid tissue, including regions near high endothelial venules in the tonsil.',
    'dc',
  ),
  Squamous_Epithelial: note(
    'Squamous cells flatten toward the surface of a layered lining. Look for maturation from the basal layer toward flat surface cells, with keratin where present.',
    'Skin and mucosal linings such as the oral cavity and esophagus.',
    'tissues',
  ),
  Keratinocyte: note(
    'The main epidermal cell. Profiles progress from deeper cuboidal cells to flattened surface layers, where mature cells form a keratin-rich barrier.',
    'Epidermis and hair follicle epithelium.',
    'skin',
  ),
  Hepatocyte: note(
    'Large polygonal cells with pink granular cytoplasm and central round nuclei, sometimes two. Look for plates of cells bordered by narrow sinusoids.',
    'Liver lobules, between vascular sinusoids and in plates extending toward central veins.',
    'glands',
  ),
  Cholangiocyte: note(
    'Bile duct lining cells form a distinct cuboidal or columnar rim around a lumen. A nearby portal vein and artery support the duct identification.',
    'Intrahepatic bile ducts in portal tracts and the extrahepatic biliary tree.',
    'glands',
  ),
  Alveolar_epithelium: note(
    'Type I pneumocytes are very thin. Type II pneumocytes look rounder or cuboidal and may bulge at septal corners. Nearby airspaces help orient the field.',
    'Along lung alveolar walls, directly facing the airspaces.',
    'respiratory',
  ),
  Airway_epithelium: note(
    'Large airways show cilia, mucus-producing goblet cells and nuclei at different heights. Smaller airways have a lower, simpler lining.',
    'Trachea, bronchi and bronchioles, along the lumen.',
    'respiratory',
  ),
  Gastric_epithelium: note(
    'Look for columnar surface mucous cells lining pits and different cell populations deeper in gastric glands. Regional gland structure varies across the stomach.',
    'Stomach mucosa, from the lumen-facing surface to the base of gastric glands.',
    'gut',
  ),
  Intestinal_epithelium: note(
    'Absorptive cells form a columnar lining interspersed with pale goblet cells. Small intestine has villi and crypts. Colon has straight crypts without villi.',
    'Small and large intestinal mucosa.',
    'gut',
  ),
  Enteroendocrine: note(
    'Gut hormone-secreting epithelial cells sit among other lining cells, often close to the basement membrane. Markers such as chromogranin help reveal their identity.',
    'Scattered through gastric glands and intestinal epithelium, including crypts.',
    'gut',
  ),
  Acinar: note(
    'Exocrine secretory cells cluster around small lumens. In serous acini, the basal cytoplasm stains blue and apical secretory granules can stain pink.',
    'Secretory end pieces of the pancreas and salivary glands.',
    'glands',
  ),
  Ductal_epithelium: note(
    'Cuboidal or columnar cells form an organized lining around a lumen. Duct caliber, cell height and relation to secretory lobules vary by gland.',
    'Ducts of exocrine glands, including salivary glands, pancreas and breast.',
    'glands',
  ),
  Renal_epithelium: note(
    'Many renal tubules have cuboidal lining cells. Proximal tubules tend to have a fuzzy brush border and a less open lumen than distal tubules.',
    'Kidney cortex and medulla, along nephron tubules and collecting ducts.',
    'kidney',
  ),
  Ovarian_stroma: note(
    'Ovarian stromal cells often have closely packed spindle nuclei around follicles. The cortex is usually more cellular than the vessel-rich medulla.',
    'Ovarian cortex between follicles and the deeper medullary connective tissue.',
    'ovary',
  ),
  Meningeal_fibroblast: note(
    'Connective-tissue cells of the meninges often appear flattened or spindle-shaped. Their relation to collagen and the brain surface is an important context clue.',
    'Dura, arachnoid and pia around the brain and spinal cord.',
    'meninges',
  ),
  Smooth_muscle: note(
    'Look for bundles of pink spindle cells with blunt-ended central nuclei and no cross-striations. In transverse sections the same cells appear rounder.',
    'Walls of blood vessels, bronchi and hollow organs such as the intestine.',
    'vessels',
  ),
  Pericyte: note(
    'Mural cells lie just outside small-vessel endothelium. A nucleus hugging a capillary can be a clue. Multiple markers and vessel context support identification.',
    'Around capillaries and small venules, closely apposed to endothelial cells.',
    'breast',
  ),
  Lymphatic_endothelial: note(
    'Flattened cells can outline a thin-walled, irregular channel. Lymphatic identity can be supported by markers such as podoplanin in a panel.',
    'Lymphatic channels in connective tissue, including around vessels and at some tumor margins.',
    'lymphatics',
  ),
  Adipocyte: note(
    'White fat cells often look like large empty circles with a thin cytoplasmic rim and a flattened peripheral nucleus because routine processing extracts lipid.',
    'Subcutaneous fat and adipose lobules around organs and blood vessels.',
    'tissues',
  ),
  Osteoblast_chondro: note(
    'NuClass groups osteoblasts and cartilage-lineage cells here. Osteoblasts can rim newly formed bone. Chondrocytes typically sit in lacunae within cartilage matrix.',
    'Bone-forming surfaces or cartilage, such as airway cartilage or articular cartilage.',
    'tissues',
  ),
  Meningioma: note(
    'Meningioma cells can form whorls, sometimes with concentrically calcified psammoma bodies. The overall pattern and tissue context are more informative than a single nucleus.',
    'Usually a mass attached to the dura around the brain or spinal cord.',
    'meningioma',
  ),
  Glioma: note(
    'Glial tumors show varied patterns, often with atypical nuclei in a fibrillary background. Subtype assignment uses architecture and, for many gliomas, molecular findings.',
    'Brain and spinal cord tissue.',
    'glioma',
  ),
  Neuron: note(
    'Many neurons have a large cell body, pale nucleus and prominent nucleolus. Basophilic Nissl substance may be visible in the cytoplasm.',
    'Gray matter of the brain and spinal cord and sensory or autonomic ganglia.',
    'neural',
  ),
  Neural_progenitor: note(
    'These precursor cells generate neural cells during development. Their position in a germinal zone and molecular markers are more informative than H&E nuclear shape.',
    'Developing central nervous system, especially ventricular and subventricular zones.',
    'progenitors',
  ),
  Astrocyte: note(
    'Supporting glia can have pale oval nuclei. Their fine branching processes are easier to see with GFAP staining, especially in reactive tissue.',
    'Brain and spinal cord gray and white matter, including around vessels and the surface of the CNS.',
    'neural',
  ),
  Oligodendrocyte: note(
    'Myelin-forming CNS cells commonly have small, compact round nuclei. A pale rim may be accentuated by fixation and should be interpreted with tissue context.',
    'CNS white matter along myelinated fibers and gray matter near some neurons.',
    'neural',
  ),
  OPC: note(
    'Oligodendrocyte precursor cells produce myelinating oligodendrocytes. They lack distinctive routine H&E features. Identification uses markers such as PDGFRA with OLIG2.',
    'Developing and mature central nervous system, including gray and white matter.',
    'opc',
  ),
  Schwann: note(
    'Peripheral nerve-supporting cells often have slender nuclei aligned with nerve fibers. They ensheath axons, and some form peripheral myelin.',
    'Peripheral nerve fascicles.',
    'peripheralNerves',
  ),
  Satellite_glia: note(
    'Small glial cells surround neuronal cell bodies in ganglia. A ring of small nuclei around a much larger neuronal soma is a helpful clue.',
    'Sensory ganglia, including dorsal root ganglia, and autonomic ganglia.',
    'peripheralNerves',
  ),
  Immune: note(
    'This branch includes lymphoid and myeloid cells. Compare nuclear shape, cytoplasmic granules and the architecture of the surrounding infiltrate.',
    'Blood, lymphoid organs, epithelial barriers and inflamed tissue.',
    'blood',
  ),
  Lymphoid: note(
    'Small lymphocytes often have round, dense nuclei and scant cytoplasm. Plasma cells, an antibody-producing branch, have more prominent cytoplasm.',
    'Lymphoid follicles and T-cell zones, blood and immune infiltrates.',
    'lymph',
  ),
  T_cell: note(
    'T cells usually have the small-lymphocyte appearance on H&E. CD3-based immunophenotyping helps distinguish them from B cells and other look-alikes.',
    'Lymph-node paracortex and T-cell zones adjoining follicles in organized lymphoid tissue.',
    'lymph',
  ),
  B_lineage: note(
    'Compare small, round mature B-cell profiles with plasma cells, which have more cytoplasm and an eccentric nucleus. Their architecture can be more informative than one profile.',
    'B-cell follicles and, for plasma cells, mucosa, inflamed stroma and lymph-node medullary cords.',
    'lymph',
  ),
  Myeloid: note(
    'Myeloid cell profiles vary widely. Look for segmented granulocyte nuclei, pale or foamy macrophage cytoplasm, and granules in mast cells.',
    'Blood and tissue compartments, with prominent recruitment at sites of injury and inflammation.',
    'blood',
  ),
  Mono_Mac: note(
    'Monocytes often have folded nuclei, while tissue macrophages can have abundant foamy or pigmented cytoplasm. Microglia are the CNS-resident branch in this tree.',
    'Blood for monocytes, tissue for macrophages and CNS parenchyma for microglia.',
    'blood',
  ),
  Nonimmune: note(
    'This branch groups epithelial, stromal and other nonimmune categories in the model. Look first for organized linings, vessels or matrix.',
    'Linings, glands, connective tissue and other organ-specific compartments.',
    'tissues',
  ),
  Epithelial: note(
    'Epithelial cells often form continuous linings, nests, tubules or glands. Architecture and the relationship to surrounding stroma help interpret the cell profile.',
    'Body surfaces, internal lumens and secretory glands.',
    'tissues',
  ),
  Stromal: note(
    'Stroma is the supportive tissue between specialized structures. Look for collagen, spindle-shaped cells, vessel walls and fat.',
    'Between glands, around vessels and within the connective tissue supporting tumors and other organs.',
    'tissues',
  ),
  Fibro_all: note(
    'Fibroblastic cells are typically spindle-shaped and associated with extracellular matrix. Tissue context helps separate organ-specific stromal populations.',
    'Connective tissue, including ovarian stroma and the meninges.',
    'tissues',
  ),
  aSMA_stromal: note(
    'This ontology group contains contractile stromal cells. Smooth muscle bundles, small-vessel mural cells and activated fibroblasts are examples.',
    'Vessel walls, stroma remodeling during injury and the muscular layers of hollow organs.',
    'vessels',
  ),
  Endothelial_all: note(
    'A thin cell layer bordering a vascular or lymphatic lumen is the architectural clue. Blood-vessel and lymphatic linings can overlap on H&E.',
    'Along the luminal surfaces of blood and lymphatic vessels.',
    'vessels',
  ),
  Other: note(
    'This NuClass group pools labels such as neural cells, glioma, meningioma and melanoma. It has a wide range of appearances.',
    'Depends on the specific category. Use the surrounding tissue to orient the field.',
    'tissues',
  ),
  Neural: note(
    'This branch spans neurons, neural precursors, glia and glioma. Neuronal cell bodies, the surrounding neuropil and nerve fiber patterns provide structural clues.',
    'Central nervous system, peripheral nerves and ganglia, depending on the cell type.',
    'neural',
  ),
  Glia: note(
    'Glia support neurons and axons. Many glial subtypes appear mainly as small nuclei on H&E, so tissue position and immunostains help distinguish them.',
    'Brain and spinal cord, peripheral nerves and ganglia, depending on the subtype.',
    'neural',
  ),
  All: note(
    'The displayed type is unresolved at this setting. Compare the nucleus with nearby cells, tissue architecture and any available markers.',
    'Across the tissue section.',
    'tissues',
  ),
};

// The stages describe typical architecture. The reviewer supplies the predicted stage and measured composition separately.
export const tlsTeaching = {
  E: {
    title: 'Early TLS',
    ...note(
      'An early lymphoid aggregate can contain mixed T cells, B cells and other immune cells. A defined B-cell follicle and follicular dendritic network are generally absent.',
      'Within or near tumors and at other sites of persistent inflammation.',
      'tlsComposition',
    ),
  },
  P: {
    title: 'Primary follicle-like TLS',
    ...note(
      'An organized B-cell follicle with a follicular dendritic cell network sits next to a T-cell zone. A germinal center has yet to form.',
      'Lymphoid aggregates within or near tumors and other chronically inflamed tissues.',
      'tlsComposition',
    ),
  },
  S: {
    title: 'Secondary follicle-like TLS',
    ...note(
      'A B-cell follicle contains a germinal center, where activated B cells proliferate. A surrounding mantle and adjacent T-cell zone may be visible.',
      'Organized lymphoid aggregates within or near tumors and other chronically inflamed tissues.',
      'tls',
    ),
  },
  Unassigned: {
    title: 'Stage unassigned',
    ...note(
      'A lymphoid aggregate can contain T cells, B cells and other immune cells. Compare the follicular organization in H&E and use marker evidence to evaluate maturation.',
      'Within or near tumors and at other sites of persistent inflammation.',
      'tlsComposition',
    ),
  },
};
