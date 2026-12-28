package app.kestelim.web.source

enum class SightKind { NATURE, HISTORY, FAITH, TREE }

class Sight(val name: String, val kind: SightKind)

/** More about a place on the municipality's own sites. */
class SightLink(val title: String, val url: String)

/** [x], [y]: where it stands on the municipality's drawing, which is a sketch and not to scale. */
class MapPlace(val name: String, val x: Float, val y: Float, val sights: List<Sight> = emptyList(), val links: List<SightLink> = emptyList())

/**
 * The district part of the municipality's "Kestel Tarih ve Turizm Haritası" (2012, a picture of 1772×1266 points), drawn
 * again as lines so that it stays sharp at any size (K-212). Places, roads and lakes are the ones on that map; the sights
 * are its own and those found for the villages it leaves empty (K-228). [MapPlace.links] are pages of the municipality. Coordinates are points of that picture.
 */
object TourismMap {
    const val LEFT = 310f
    const val TOP = 765f
    const val WIDTH = 550f
    const val HEIGHT = 475f

    private fun nature(vararg n: String) = n.map { Sight(it, SightKind.NATURE) }
    private fun history(vararg n: String) = n.map { Sight(it, SightKind.HISTORY) }
    private fun faith(vararg n: String) = n.map { Sight(it, SightKind.FAITH) }
    private fun tree(vararg n: String) = n.map { Sight(it, SightKind.TREE) }
    private fun guide(title: String, path: String) = SightLink(title, "${WebParsers.BASE}/tarihi-merkez/$path")
    private fun project(title: String, path: String) = SightLink(title, "${ServicePages.EVENTS}/tr/proje/$path")

    val PLACES = listOf(
        MapPlace(
            "Kestel Merkez", 358f, 994f,
            history("Kestel Kalesi", "Vani Mehmet Hamamı") + faith("Vani Mehmet Camii", "Kale Camii", "Çınar Camii"),
            listOf(guide("Kestel Kalesi", "kestel-kalesi/1"), guide("Vani Mehmet Efendi Camisi", "vani-mehmet-efendi-camisi/2")),
        ),
        MapPlace("Aksu", 561f, 1066f, history("Köprü", "Hamam", "Han Kapısı", "Konak", "İmam Evi", "Çeşmeler") + faith("Cami", "Çiçek Dede Türbesi", "Şehitlik") + tree("Çınar")),
        MapPlace("Alaçam", 512f, 1174f, nature("Alaçam Şelalesi", "Aynalı Göl", "Kara Göl", "Kilimli Göl", "Buzlu Göl") + faith("Cami"), listOf(guide("Alaçam Şelalesi ve Kanyonu", "alacam-selalesi-ve-kanyonu/6"))),
        MapPlace("Babasultan", 662f, 1212f, history("Hamam", "Çeşme") + faith("Cami", "Türbe") + tree("Çınar"), listOf(guide("Baba Sultan Camisi ve Türbesi", "baba-sultan-camisi-ve-turbesi/4"))),
        MapPlace("Barakfakih", 484f, 900f, history("Tarihî Konak") + faith("Barakfakih Türbesi", "Cami") + tree("Barakfakih Çınarı")),
        MapPlace("Derekızık", 370f, 1066f, nature("Küreklidere Şelalesi") + history("Roma Yolu", "Manastır Kalıntısı", "Kaynarca Çeşmesi", "Köprü") + faith("Cami") + tree("Çınar"), listOf(guide("Küreklidere Şelalesi", "kureklidere-selalesi/5"))),
        MapPlace("Dudaklı", 558f, 912f, nature("Çınarlı Yol") + faith("Cami") + tree("Dudaklı Çınarı", "Selviler")),
        MapPlace("Erdoğan", 650f, 976f, nature("Erdoğan Göleti") + history("Roma Yolu", "Çeşme") + faith("Aydoğdu Türbesi Şehitliği")),
        MapPlace("Kayacık", 550f, 839f, history("Tarihî Konaklar", "Hamam", "Çeşme") + faith("Cami")),
        MapPlace("Narlıdere", 522f, 888f, nature("Narlıdere Şelalesi", "Narlıdere Kanyonu", "Kaya Tırmanışı") + history("Köprü") + faith("Cami")),
        MapPlace("Osmaniye", 442f, 1120f, nature("Alaçam-Saitabat Yürüyüşü") + faith("Cami")),
        MapPlace("Saitabat", 406f, 1115f, nature("Saitabat Şelalesi") + history("Köprü", "Saitabat Köyü Çeşmesi") + faith("Cami"), listOf(guide("Saitabat Şelalesi", "saitabat-selalesi/3"))),
        MapPlace("Ağlaşan", 505f, 782f, nature("Ağlaşan Göleti") + faith("Ağlaşan Camii")),
        MapPlace("Kozluören", 631f, 1169f, history("Ören Yeri", "Er Meydanı"), listOf(project("Geleneksel Kozluören Yağlı Güreşleri", "geleneksel-kozluoren-yagli-guresleri"))),
        MapPlace("Burhaniye", 419f, 1066f, nature("Köy Pınarı", "Bursa Ovası Manzarası")),
        MapPlace("Çataltepe", 452f, 996f, history("Eski Yenişehir Yolu")),
        MapPlace("Gölbaşı", 623f, 927f, nature("Gölbaşı Göleti", "Gölbaşı Piknik Alanı")),
        MapPlace("Gölcük", 676f, 800f, nature("Kavaklar Göleti") + faith("Köy Yatırları")),
        MapPlace("Gözede", 502f, 1102f, nature("Uludağ Manzarası") + history("Osmanlı Mezar Taşları") + faith("Göz Dede Mezarı")),
        MapPlace("Lütfiye", 559f, 1137f),
        MapPlace("Nüzhetiye", 615f, 806f, nature("Gölcük-Kayacık Yürüyüşü") + history("Eski Yerleşim Yeri")),
        MapPlace("Orhaniye", 456f, 1125f, nature("Deliçay Vadisi", "Uludağ Yürüyüş Yolu")),
        MapPlace("Sayfiye", 599f, 1199f, nature("Baydın Yaylası", "Aktaş Tepe")),
        MapPlace("Seymen", 711f, 945f, nature("Kızılcıklı Boğazı")),
        MapPlace("Soğuksu", 768f, 982f, nature("Soğuk Pınar")),
        MapPlace("Şevketiye", 594f, 1148f, nature("Aceli Konağı", "Çelebi Yaylası")),
        MapPlace("Kazancı", 627f, 1104f, history("Kazancı Geçidi")),
        MapPlace("Turanköy", 622f, 980f, nature("Göl ve Ova Manzarası")),
        MapPlace("Ümitalan", 645f, 1072f, nature("Meyve Bahçeleri")),
        MapPlace("Yağmurlu", 733f, 1018f),
    )

    /** The town's neighbourhoods and Serme: not on the map, so without a spot of their own there (they carry the town's). */
    val HOODS = listOf(
        "Ahmet Vefik Paşa" to emptyList(), "Esentepe" to emptyList(), "Kale" to history("Kestel Kalesi"), "Serme" to emptyList(),
        "Vani Mehmet" to history("Vani Mehmet Hamamı") + faith("Vani Mehmet Camii"), "Yeni Mahalle" to emptyList(),
    ).map { (name, sights) -> MapPlace(name, 358f, 994f, sights) }

    /** Everywhere with a page of its own. New ones go to the end: the page's address is the place's number here. */
    val ALL = PLACES + HOODS

    /** Names written on the map that are not places to choose. */
    val WATER_NAME = MapPlace("Gölbaşı Gölü", 588f, 946f)
    val ROAD_NAMES = listOf(MapPlace("Ankara Yolu", 440f, 961f), MapPlace("Eski İnegöl Yolu", 475f, 1050f), MapPlace("Eskişehir Yolu", 757f, 1161f), MapPlace("Bilecik Yolu", 690f, 959f), MapPlace("Çevre Yolu", 470f, 909f))

    private fun line(points: String) = points.split(' ').map { p -> p.split(',').let { (x, y) -> x.toFloat() to y.toFloat() } }

    val TOWN = line("367,961 388,965 385,974 391,978 385,984 391,987 384,993 385,1003 383,1013 373,1014 370,1023 345,1023 327,1019 330,1008 323,994 335,992 340,981 352,972 368,970")

    val LAKES = listOf(
        "564,951 568,937 575,939 580,930 588,936 594,935 597,930 601,930 607,939 608,946 601,947 597,953 592,951 593,957 586,962 580,961 577,957",
        "622,849 632,846 634,842 638,843 640,856 636,860 625,855", "656,1000 660,1000 663,1005 659,1008 655,1006", "619,1139 623,1136 622,1130 626,1134 626,1138", "582,1079 585,1075 591,1079",
    ).map(::line)

    val MAIN_ROADS = listOf(
        "419,869 436,877 446,885 455,894 467,907 484,921 503,937 518,946 526,959 536,974 545,982 560,992 573,998 580,1008 587,1015 595,1017 603,1014 609,1006 614,997 625,988 644,973 668,965 690,959 712,953 726,946 741,930",
        "402,962 415,960 440,961 470,962 500,966 540,970 575,976 600,976 617,981 625,987 630,998 636,1015 645,1040 653,1062 655,1076 663,1086 671,1094 673,1108 684,1125 700,1141 724,1154 740,1160 757,1161 775,1170 792,1180 808,1195 830,1212 852,1228",
    ).map(::line)

    val ROADS = listOf(
        "505,782 515,785 521,789 519,800 517,815 515,830 511,845 521,852 519,861 523,875 522,888",
        "521,852 524,846 532,842 542,845 550,843 556,844 565,852 573,849 583,853 589,860 594,852 594,843 601,836 606,824 609,818 609,808 615,806",
        "615,806 623,824 631,826 630,836 634,841 644,841 649,836 662,824 672,804 677,802 694,800",
        "649,836 651,843 649,858 656,869 652,879 648,889 643,893 646,901 638,912 634,925 639,933 626,936 633,942 627,955 625,962 621,969 622,980",
        "646,901 650,905 645,909 656,915 655,927 645,940 633,955 632,961 625,962",
        "522,888 521,897 510,900 503,903 484,900 486,907 480,920 475,930 465,937 463,945 463,955 461,961",
        "522,888 529,893 529,908 535,915 558,912 564,918 564,925 558,932 558,945 553,962 551,970",
        "535,915 533,925 528,934 536,949 530,953 520,950",
        "429,868 434,882 441,893 448,899 450,917 456,925 454,931 450,931 449,945 441,953 435,959", "456,925 461,929 465,937",
        "623,927 617,936 609,942", "561,970 568,964 580,966 586,960",
        "378,988 395,988 398,985 408,984 410,988 419,989 421,984 428,991 437,997 452,996 454,1005 447,1015 447,1030 448,1040 446,1047",
        "345,1000 374,1025 395,1040 414,1049 430,1048 446,1047 475,1050 499,1052 522,1059 540,1065 550,1067 561,1066 565,1075 570,1068 576,1082 588,1088 600,1092 612,1091 624,1085 634,1076 645,1072 652,1076 655,1076",
        "370,962 388,964 402,962",
        "384,1035 375,1037 365,1033 362,1038 364,1050 370,1066 380,1075 391,1083 390,1100 386,1103 389,1118 396,1115 406,1115",
        "391,1083 399,1085 408,1092 416,1097 422,1107 432,1115 442,1120 456,1125", "386,1103 378,1097 377,1087", "430,1048 430,1060 419,1066",
        "499,1052 504,1060 506,1078 501,1080 497,1090 493,1100 496,1106 502,1103",
        "523,1060 523,1070 538,1076 532,1081 535,1088 530,1098 526,1100 524,1113 519,1122 523,1127 516,1130 514,1140 517,1150 521,1158 520,1167 512,1174 510,1180 508,1195 505,1204",
        "561,1066 562,1080 567,1090 570,1100 573,1110 565,1113 556,1124 559,1137 570,1145 574,1152 581,1148 588,1155 594,1148 601,1142 601,1129 608,1122 615,1121 622,1114 627,1104 622,1094 622,1088",
        "588,1155 579,1155 576,1163 578,1172 573,1180 578,1190 577,1200 589,1206 599,1199 604,1197 612,1200 622,1200 632,1205 634,1214 645,1213 654,1218 662,1212",
        "627,1104 634,1107 641,1117 650,1119 656,1115 660,1117 672,1111", "654,1118 646,1140 637,1160 631,1169 637,1176 656,1182",
        "705,1147 697,1157 696,1164 682,1168 668,1168 657,1172 657,1190 653,1202 662,1212", "660,1117 684,1130 700,1141",
        "711,945 712,953 709,960 704,965 704,973 712,979 725,980 738,983 742,980 750,977 768,982 780,987 790,992", "720,980 722,995 731,1004 728,1013 733,1018",
        "622,980 650,976 660,972 680,965 712,953", "650,976 646,990 630,999",
    ).map(::line)
}
