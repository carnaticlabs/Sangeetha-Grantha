import type { ComparisonName } from '../utils/ragaFamilies';

export const comparisonVersion = '2026-12-13.1';
export const chakras = ['Indu', 'Netra', 'Agni', 'Veda', 'Bāṇa', 'Ṛtu', 'Ṛṣi', 'Vasu', 'Brahma', 'Diśi', 'Rudra', 'Āditya'];
export const chakra = (position: number) => chakras[Math.floor((position - 1) / 6)];
export const madhyama = (position: number) => position <= 36 ? 'Śuddha madhyama' : 'Prati madhyama';
export type Scheme = ComparisonName['scheme'];
export const schemes: Scheme[] = ['Sampūrṇa', 'Asampūrṇa'];

export interface Reading extends ComparisonName {
    title: string;
    url: string;
    locator: string;
    status: 'provisional' | 'pending';
}

// Explicit numbers prevent an omitted reading from shifting subsequent positions.
// Modern spellings follow the local reference catalogue where possible.
const pairs: [number, string, string][] = [
    [1, 'Kanakāngi', 'Kanakāmbari'],
    [2, 'Ratnāngi', 'Phēnadyuti'],
    [3, 'Gānamūrti', 'Gānasāmavarāḷi'],
    [4, 'Vanaspati', 'Bhānumati'],
    [5, 'Mānavati', 'Manōrañjani'],
    [6, 'Tānarūpi', 'Tanukīrti'],
    [7, 'Senāvati', 'Sēnāgraṇi'],
    [8, 'Hanumatodi', 'Janatōḍi'],
    [9, 'Dhenukā', 'Dhunibhinnaṣaḍjam'],
    [10, 'Nātakapriyā', 'Naṭābharaṇam'],
    [11, 'Kokilapriyā', 'Kōkilāravam'],
    [12, 'Rūpavati', 'Rūpavati'],
    [13, 'Gāyakapriyā', ''],
    [14, 'Vakuḷābharaṇam', ''],
    [15, 'Māyāmāḻavagouḻai', 'Māḷavagauḷa'],
    [16, 'Chakravākam', 'Tōyavēgavāhini'],
    [17, 'Sūryakāntam', 'Chāyāvati'],
    [18, 'Hātakāmbari', 'Jayaśuddhamāḷavi'],
    [19, 'Jhankāradhvani', 'Jhaṅkārabhramari'],
    [20, 'Natabhairavi', 'Nārīrītigauḷa'],
    [21, 'Kīravāṇi', 'Kiraṇāvali'],
    [22, 'Kharaharapriyā', 'Śrī'],
    [23, 'Gourimanohari', 'Gaurīvēḷāvaḷi'],
    [24, 'Varuṇapriyā', 'Vīravasantam'],
    [25, 'Māraranjani', 'Śarāvati'],
    [26, 'Chārukesi', 'Taraṅgiṇi'],
    [27, 'Sarasāngi', 'Saurasēna'],
    [28, 'Harikāmbhōji', 'Harikēdāragauḷa'],
    [29, 'Dhīraśankarābharaṇam', 'Dhīraśaṅkarābharaṇam'],
    [30, 'Nāganandini', 'Nāgābharaṇam'],
    [31, 'Yāgapriyā', 'Kalāvati'],
    [32, 'Rāgavardhini', 'Rāgacūḍāmaṇi'],
    [33, 'Gāngeyabhuśani', 'Gaṅgātaraṅgiṇi'],
    [34, 'Vāgadhīśvari', 'Bhōgacchāyānāṭa'],
    [35, 'Śūlini', 'Śailadēśākṣi'],
    [36, 'Chalanāṭṭai', 'Calanāṭa'],
    [37, 'Sālagam', 'Saugandhini'],
    [38, 'Jalārnavam', 'Jaganmōhanam'],
    [39, 'Jhālavarāḷi', 'Dhālivarāḷi'],
    [40, 'Navanītam', 'Nabhōmaṇi'],
    [41, 'Pāvani', 'Kumbhiṇi'],
    [42, 'Raghupriyā', 'Ravikriyā'],
    [43, 'Ghavāmbhodi', 'Gīrvāṇi'],
    [44, 'Bhavapriyā', 'Bhavānī'],
    [45, 'Śubhapantuvarāḷi', 'Śivapantuvarāḷi'],
    [46, 'Śadvidamārgini', 'Stavarāja'],
    [47, 'Suvarnāngi', 'Sauvīra'],
    [48, 'Divyamaṇi', 'Jīvantikā'],
    [49, 'Dhavaḻāmbari', 'Dhavaḷāṅga'],
    [50, 'Nāmanārāyaṇi', 'Nāmadēśi'],
    [51, 'Kāmavardhani', 'Kāśirāmakriyā'],
    [52, 'Rāmapriyā', 'Ramāmanōhari'],
    [53, 'Gamanāśrama', 'Gamakakriyā'],
    [54, 'Viśvambari', 'Vaṃśavatī'],
    [55, 'Śāmaḻāngi', 'Śāmaḷa'],
    [56, 'Śanmukhapriyā', 'Cāmara'],
    [57, 'Simhendramadhyamam', 'Sumadyuti'],
    [58, 'Hemavati', 'Dēśīsiṃharavam'],
    [59, 'Dharmavati', 'Dhāmavati'],
    [60, 'Nītimati', 'Niṣadha'],
    [61, 'Kāntāmani', 'Kuntala'],
    [62, 'Riśabhapriyā', 'Ratipriyā'],
    [63, 'Latāngi', 'Gītapriyā'],
    [64, 'Vāchaspati', 'Bhūṣāvati'],
    [65, 'Mechakalyāni', 'Śāntakalyāṇi'],
    [66, 'Chitrāmbari', 'Caturaṅgiṇi'],
    [67, 'Sucharitrā', 'Santānamañjari'],
    [68, 'Jyothisvarūpiṇi', 'Jōti'],
    [69, 'Dhātuvardhani', 'Dhautapañcamam'],
    [70, 'Nāsikābhūśaṇi', 'Nāsāmaṇi'],
    [71, 'Kōsalam', 'Kusumākara'],
    [72, 'Rasikapriyā', 'Rasamañjari'],
];

export const readings = pairs.flatMap(([position, modern, historical]): Reading[] => {
    const volume = position <= 24 ? '2023/11/ssp_cakram1-4' : position <= 36 ? '2022/03/ssp_cakram5-6' : '2022/03/ssp_7to12';
    return [
        { position, scheme: 'Sampūrṇa', name: modern, status: 'provisional',
            title: 'Asampurna Melakarta', url: 'https://en.wikipedia.org/wiki/Asampurna_Melakarta',
            locator: `Comparison table, row ${position}, modern name` },
        { position, scheme: 'Asampūrṇa', name: historical, status: historical ? 'provisional' : 'pending',
            title: 'Saṅgīta Sampradāya Pradarśinī', locator: `English web edition, mēḷa ${position}`,
            url: `https://guruguha.org/wp-content/uploads/${volume}.pdf` },
    ];
});

export function indexReadings(rows: readonly Reading[]) {
    const index: Record<Scheme, Map<number, Reading>> = { Sampūrṇa: new Map(), Asampūrṇa: new Map() };
    for (const row of rows) {
        const { scheme, position, name, status, url, title, locator } = row;
        if (!Number.isInteger(position) || position < 1 || position > 72 || index[scheme].has(position)
            || !title.trim() || !locator.trim() || !url.startsWith('https://') || Boolean(name.trim()) !== (status === 'provisional')) {
            throw new Error(`Invalid comparison entry at ${scheme} ${position}`);
        }
        index[scheme].set(position, row);
    }
    return index;
}
export const comparison = indexReadings(readings);
export const label = (scheme: Scheme, position: number) => comparison[scheme].get(position)?.name || 'Reference pending';
