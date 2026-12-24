import type { GlossaryTerm } from './types'
import { LESSONS } from './lessons'
import { COURSES } from './courses'

/* id | English | abbreviation | Arabic | definition | simple Arabic | example
   A leading * marks a definition whose wording comes from the slides; the rest are explanatory additions. */
const RAW = `
signal|Signal||إشارة|A physical quantity that varies with time and carries information.|موجة تتغير مع الزمن وتحمل المعلومات.|موجة Wi-Fi بين الهاتف والراوتر
*frequency|Frequency|F|تردد|The number of occurrences of a repeating event per unit of time (F = 1/Period).|كم دورة تحدث في الثانية.|2.4 GHz = ‏2.4 مليار دورة في الثانية
period|Period|T|زمن دوري|The time needed to complete one full cycle; the inverse of frequency.|زمن دورة واحدة كاملة.|T = 1 µs عند 1 MHz
amplitude|Amplitude|A|سعة|The maximum displacement of a wave from its zero line.|ارتفاع الموجة عن خط الصفر.|موجة أعلى في الرسم = سعة أكبر
*time-domain|Time Domain||مجال زمني|Represents how a signal (amplitude) changes over time.|رسم الإشارة مع الوقت.|شاشة راسم الإشارة
*freq-domain|Frequency Domain||مجال ترددي|Measures signal amplitude for every frequency, i.e. depicts all sinusoidal signals composing the measured signal.|قائمة الترددات المكوّنة للإشارة وقوة كل منها.|شاشة محلل الطيف
fft|Fast Fourier Transform|FFT|تحويل فورييه السريع|A fast algorithm that converts a signal from the time domain to the frequency domain.|أداة تكشف مكونات الإشارة.|اهتزاز مركب يظهر ثلاثة خطوط
*channel|Frequency Channel||قناة ترددية|A designated radio frequency (or, equivalently, wavelength) assigned by a competent frequency assignment authority for the operation of a radio station or any RF application.|جزء محدد من الطيف للاستخدام.|القناة 6 في 2.4 GHz
rf|Radio Frequency|RF|تردد راديوي|The part of the electromagnetic spectrum used for radio communication.|الترددات المستخدمة للاتصال اللاسلكي.|Wi-Fi وإذاعة FM
center-freq|Center Frequency||تردد مركزي|The middle frequency of a channel, used to identify it.|منتصف القناة.|القناة 1 مركزها 2.412 GHz
*wavelength|Wavelength|λ|طول موجي|The distance between identical points (adjacent crests) in the adjacent cycles of a waveform signal.|المسافة بين قمتين متتاليتين.|12.5 cm عند 2.4 GHz
*interference|Interference||تداخل|The net effect of the combination of two or more wave trains moving on intersecting or coincident paths.|ناتج التقاء موجتين أو أكثر.|شبكتان على قناتين متراكبتين
constructive|Constructive Interference||تداخل بنّاء|Waves combine in phase and the resulting amplitude increases.|موجتان تتعاونان.|قمة مع قمة
destructive|Destructive Interference||تداخل هدّام|Waves combine out of phase and the resulting amplitude decreases.|موجتان تتعاكسان.|قمة مع قاع
phase|Phase||طور|The position of a point within the wave cycle, measured as an angle.|أين تقف الموجة من دورتها.|فرق 180° يعكس الموجة
*decibel|Decibel|dB|ديسيبل|Expresses the ratio of two values of a power or root-power quantity on a logarithmic scale.|وحدة نسبة لوغاريتمية.|+3 dB ≈ ضعف القدرة
dbm|Decibel-milliwatt|dBm|ديسيبل نسبة إلى ملي واط|Absolute power level relative to 1 mW: dBm = 10 log10(P / 1 mW).|قدرة فعلية مقارنة بـ 1 mW.|100 mW = 20 dBm
dbw|Decibel-watt|dBW|ديسيبل نسبة إلى واط|Absolute power level relative to 1 W: dBW = 10 log10(P / 1 W).|قدرة فعلية مقارنة بـ 1 W.|1 W = 0 dBW = 30 dBm
dbi|Decibel-isotropic|dBi|ديسيبل نسبة إلى هوائي متساوي الاتجاهات|Antenna gain relative to an ideal isotropic antenna.|مقدار تركيز الهوائي للطاقة.|هوائي 4 dBi في الشريحة 15
*rssi|Received Signal Strength Indicator|RSSI|مؤشر قوة الإشارة المستقبلة|A measurement of how well your device can hear a signal from an access point or router.|كم الإشارة مسموعة.|−50 dBm أقوى من −80 dBm
sensitivity|Receiver Sensitivity||حساسية المستقبل|The threshold level that divides intelligible, useful signals from unintelligible ones.|أضعف إشارة يفهمها الجهاز.|−90 dBm أفضل من −80 dBm
*snr|Signal to Noise Ratio|SNR|نسبة الإشارة إلى الضوضاء|Measures how good the received signal is: SNR = RSSI – Noise.|كم الإشارة أعلى من الضجيج.|−54 − (−90) = 36 dB
noise|Noise||ضوضاء|Unwanted energy that interferes with the wanted signal.|طاقة غير مرغوبة تشوش على الإشارة.|فرن ميكروويف يعمل
noise-floor|Noise Floor||مستوى الضوضاء|The total level of background noise at the receiver.|الضجيج الدائم في الخلفية.|−90 dBm
path-loss|Path Loss||فقد المسار|The reduction in signal power as it travels; it depends on distance.|ضعف الإشارة مع المسافة.|69 dB في مثال الشريحة 15
attenuation|Attenuation||توهين|The reduction of signal strength caused by distance, cables or obstacles.|ضعف الإشارة لأي سبب.|حائط يسبب فقد 3 dB
gain|Gain||كسب|The increase of signal power in a direction, e.g. by an antenna.|زيادة القدرة في اتجاه معين.|+4 dBi
link-budget|Link Budget||ميزانية الوصلة|The sum of all gains and losses from transmitter to receiver.|حساب ما يصل بعد كل كسب وفقد.|20 − 2 + 4 − 69 + 4 − 2 = −45 dBm
transmitter|Transmitter|TX|مرسل|The device that generates and sends the RF signal.|الجهاز الذي يبث.|نقطة الوصول أثناء الإرسال
transmission|Transmission (through an object)||نفاذ|The wave passes through an object.|عبور الموجة خلال الجسم.|جدار جبسي
reflection|Reflection||انعكاس|The wave bounces off a surface.|ارتداد الموجة.|خزانة معدنية
refraction|Refraction||انكسار|The wave changes direction when it enters a medium of different density.|انحراف عند تغير الوسط.|زجاج سميك
diffraction|Diffraction||حيود|The wave bends around the edges of an obstacle.|التفاف حول الحواف.|حافة مبنى
absorption|Absorption||امتصاص|The object converts the wave energy to heat, so the signal weakens.|الجسم «يشرب» الموجة.|الماء وجسم الإنسان
scattering|Scattering||تشتت|The wave is broken into many weaker waves in different directions.|تبعثر في كل اتجاه.|أوراق الشجر
multipath|Multipath Fading||خفوت تعدد المسارات|Copies of the signal arrive by several paths with different delays and combine, so the received power fluctuates.|نسخ متأخرة تتجمع عند المستقبل.|انعكاسات من المباني
los|Line of Sight|LOS|خط نظر مباشر|A direct, unobstructed path between transmitter and receiver.|مسار مباشر.|هوائيان على سطحين متقابلين
nlos|Non-Line of Sight|NLOS|مسار غير مباشر|The signal reaches the receiver by reflections or around obstacles.|وصول عبر انعكاسات.|راوتر في غرفة أخرى
modulation|Modulation||تضمين|Varying a property of a carrier wave to carry data; its techniques determine the bits per symbol.|تحميل البيانات على الموجة.|256-QAM
demodulation|Demodulation||فك التضمين|Recovering the data from the modulated carrier at the receiver.|استخراج البيانات من الموجة.|عمل المستقبل
multiplexing|Multiplexing||تعدد الإرسال|Combining several signals over one shared medium.|عدة إشارات على وسط واحد.|FDM وTDM
ofdm|Orthogonal Frequency-Division Multiplexing|OFDM|تعدد بتقسيم التردد المتعامد|Splits data over many closely spaced orthogonal subcarriers; OFDM channels are 20 MHz wide.|تقسيم البيانات على حوامل كثيرة.|802.11a/g/n/ac
em-spectrum|Electromagnetic Spectrum||طيف كهرومغناطيسي|The full range of electromagnetic waves ordered by frequency or wavelength.|كل الموجات من الراديو إلى غاما.|الضوء المرئي جزء منه
rf-spectrum|RF Spectrum||طيف راديوي|The range of frequencies used for radio communications.|جزء الراديو من الطيف.|مخطط توزيع الترددات
*regulatory|Regulatory Body||جهة تنظيمية|Regulates or decides which part of the RF spectrum can be used for a particular purpose, and how it can be used.|جهة تنظم استخدام الطيف.|FCC في US
*itu-r|ITU Radiocommunication Sector|ITU-R|قطاع الاتصالات الراديوية بالاتحاد الدولي للاتصالات|Maintains spectrum and frequency assignments in three distinct regions.|تنسيق عالمي للطيف.|Region 1: أوروبا وأفريقيا وشمال آسيا
*fcc|Federal Communications Commission|FCC|لجنة الاتصالات الفيدرالية|The regulatory body of the US.|الجهة المنظمة في أمريكا.|حدود قدرة UNII
*etsi|European Telecommunications Standards Institute|ETSI|المعهد الأوروبي لمعايير الاتصالات|Listed in the lecture as the European body.|معايير الاتصالات في أوروبا.|معايير أجهزة Wi-Fi الأوروبية
*tx-power|Maximum Transmit Power||قدرة الإرسال القصوى|The power limit that regulatory bodies set in addition to frequencies.|حد أعلى للبث.|1000 mW لـ UNII-1 في رسم FCC
*ism|Industrial, Scientific, and Medical Bands|ISM|النطاقات الصناعية والعلمية والطبية|A portion of the RF spectrum reserved globally by the ITU for industrial, scientific and medical applications.|ترددات للأجهزة الصناعية والعلمية والطبية.|2.4 GHz
licensed|Licensed Band||نطاق مرخص|Spectrum that needs an individual licence and gives protected use to its holder.|تردد محجوز لصاحب الترخيص.|شبكات المحمول
unlicensed|Unlicensed Band||نطاق غير مرخص|Spectrum usable without an individual licence, but still under rules and power limits.|بلا رخصة فردية لكن بشروط.|Wi-Fi وBluetooth
*ieee|Institute of Electrical and Electronics Engineers|IEEE|معهد مهندسي الكهرباء والإلكترونيات|Develops and maintains standards such as the 802.11 set.|يكتب المعايير.|802.3 للإيثرنت
*wifi-alliance|Wi-Fi Alliance||تحالف Wi-Fi|A nonprofit industry association made up of wireless manufacturers that tests and certifies product interoperability.|يختبر توافق المنتجات.|شعار Wi-Fi CERTIFIED
*wifi-certified|Wi-Fi CERTIFIED||شهادة Wi-Fi|A program introduced by the Wi-Fi Alliance in 2000 to address the problem of incompatible wireless products.|ختم التوافق.|علبة راوتر عليها الشعار
wlan|Wireless Local Area Network|WLAN|شبكة محلية لاسلكية|A wireless network covering a building or campus; standardised as IEEE 802.11.|شبكة لاسلكية بحجم مبنى.|Wi-Fi المنزل
wifi-generation|Wi-Fi Generation||جيل Wi-Fi|A marketing number for an 802.11 amendment.|رقم مبسط بدل اسم المعيار.|Wi-Fi 6 = 802.11ax
link-rate|Maximum Link Rate||معدل الربط الأقصى|The theoretical physical-layer rate of a standard, higher than real throughput.|سرعة نظرية قصوى.|802.11ac حتى 6933 Mbit/s
mimo|Multiple Input Multiple Output|MIMO|هوائيات متعددة للإرسال والاستقبال|Using several antennas to send more than one spatial stream at the same time.|شاحنات متوازية.|راوتر 4×4
channel-width|Channel Width (Bandwidth)||عرض القناة|The amount of spectrum a channel occupies, in MHz.|اتساع الطريق.|20 و40 و80 و160 MHz
data-rate|Data Rate||معدل البيانات|The speed at which bits are sent over the air.|سرعة إرسال البتات.|54 Mbps عند SNR = 21
coverage|Coverage||تغطية|The area where the signal supports a usable connection.|المنطقة التي يعمل فيها الاتصال.|2.4 GHz أوسع من 5 GHz
band24|2.4 GHz Band||نطاق 2.4 GHz|A crowded band with longer range and only three non-overlapping 20 MHz channels.|أبعد لكنه مزدحم.|القنوات 1 و6 و11
band5|5 GHz Band||نطاق 5 GHz|A band with many non-overlapping channels, less interference and shorter range.|أسرع وأقصر مدى.|القناة 36
airtime|Packet Airtime||زمن الإرسال على الهواء|The time a packet occupies the wireless medium; it depends on speed and size.|مدة حجز الهواء.|1024 Byte عند 1 Mbps ≈ 9 ms
overhead|Overhead||حمل إضافي|Time or bytes spent on headers, preambles, gaps and acknowledgments rather than user data.|ما ليس بيانات المستخدم.|SIFS وACK
*aci|Adjacent Channel Interference|ACI|تداخل القنوات المتجاورة|Interference between nearby APs on different channels whose spectra overlap.|قنوات قريبة متراكبة.|القنوات 3 و6
non-overlap|Non-Overlapping Channels||قنوات غير متداخلة|Channels whose spectra do not overlap; 1, 6 and 11 in 2.4 GHz.|قنوات لا يمس بعضها بعضًا.|1 و6 و11
*cci|Co-Channel Interference|CCI|تداخل القناة نفسها|Occurs when 2 or more APs in the same area are operating on the same channel.|نقطتان على القناة نفسها.|6 و6
*cell|Cell||خلية|The coverage area for an AP.|منطقة تغطية نقطة الوصول.|دائرة حول AP
*csma-ca|Carrier Sense Multiple Access with Collision Avoidance|CSMA/CA|تحسس الحامل مع تجنب التصادم|Allows clients to send and receive using the wireless shared medium by sensing it and backing off.|استمع ثم تكلم.|Backoff عشوائي قبل الإرسال
freq-reuse|Frequency Reuse||إعادة استخدام التردد|Assigning the same channel to cells far enough apart.|تكرار القناة بعيدًا.|نمط 1-6-11
unii|Unlicensed National Information Infrastructure|UNII|نطاقات 5 GHz غير المرخصة|The sub-bands of 5 GHz: UNII-1, 2a, 2c (Extended) and 3.|أحياء نطاق 5 GHz.|UNII-1: ‏36–48
*dfs|Dynamic Frequency Selection|DFS|اختيار ديناميكي للتردد|A channel allocation scheme designed to prevent interference by avoiding co-channel operation with systems that predated Wi-Fi, such as radar.|غادر القناة إذا سمعت رادارًا.|القناة 100
radar|Radar||رادار|A licensed system (military, weather) that has priority on part of 5 GHz.|نظام له الأولوية.|رادار الطقس TDWR
wpan|Wireless Personal Area Network|WPAN|شبكة شخصية لاسلكية|A wireless network around one person.|شبكة حول جسمك.|Bluetooth
wman|Wireless Metropolitan Area Network|WMAN|شبكة لاسلكية حضرية|A wireless network covering a city.|شبكة بحجم مدينة.|WiMAX
wwan|Wireless Wide Area Network|WWAN|شبكة لاسلكية واسعة|A wireless network covering a country or more.|شبكة بحجم دولة.|4G و5G
half-duplex|Half Duplex||ازدواج نصفي|Both directions are possible, but not at the same time.|تكلم أو اسمع، لا الاثنين معًا.|ووكي توكي
*shared-medium|Shared Medium||وسط مشترك|The channel is shared among all clients.|هواء واحد للجميع.|كل عملاء القناة 6
*bss|Basic Service Set|BSS|مجموعة خدمة أساسية|The building block (a fundamental unit) of a wireless network.|AP مع أجهزتها.|راوتر المنزل وأجهزته
ap|Access Point|AP|نقطة وصول|Connects wireless devices to an adjacent wired LAN.|باب الشبكة اللاسلكي.|جهاز السقف في الجامعة
sta|Station|STA|محطة|Any device with an 802.11 interface.|أي جهاز Wi-Fi.|هاتف أو لابتوب
infrastructure|Infrastructure Mode||وضع البنية التحتية|A mode in which all traffic passes through an AP.|كل شيء عبر AP.|شبكة المنزل
*ssid|Service Set Identifier|SSID|اسم الشبكة|A name used to identify a wireless network to the clients; up to 32 characters and case-sensitive.|الاسم الذي تختاره في هاتفك.|MyNetwork
*bssid|Basic Service Set Identifier|BSSID|معرّف مجموعة الخدمة|A unique 48-bit MAC address that identifies a specific Wi-Fi network.|عنوان نقطة محددة.|0025.9e45.24a0
essid|Extended Service Set Identifier|ESSID|معرّف المجموعة الموسعة|The network name shared by all APs of an ESS.|الاسم المشترك لكل الفروع.|employee
*ds|Distribution System|DS|نظام توزيع|The upstream wired Ethernet for the wireless BSS.|السلك الذي خلف AP.|مبدّل الشبكة
vlan|Virtual Local Area Network|VLAN|شبكة محلية افتراضية|A logical separation of a switched network.|تقسيم منطقي للشبكة.|VLAN 10
*ess|Extended Service Set|ESS|مجموعة خدمة موسعة|Allows multiple APs to work together to create a single, seamless wireless network.|عدة نقاط باسم واحد.|شبكة الجامعة
roaming|Roaming||تجوال|A client moves from one AP to another within the same ESS.|انتقال بين النقاط دون تغيير الشبكة.|من الاستقبال إلى المكتب
*load-balancing|Load Balancing||موازنة الأحمال|Distributing the load of connected devices across different APs.|توزيع الأجهزة على النقاط.|قاعة فيها 3 APs
*ibss|Independent Basic Service Set|IBSS|مجموعة خدمة مستقلة|Composed of 2 or more wireless clients communicating directly.|أجهزة دون راوتر.|لابتوبان مباشرة
adhoc|Ad-hoc Mode||وضع مباشر|The operating mode of an IBSS, without an AP.|شبكة مؤقتة مباشرة.|نقل ملفات ميداني
*ap-mode|AP Mode||وضع نقطة وصول|Also called infrastructure mode; connects a group of wireless devices to an adjacent wired LAN.|الجهاز يوزع لاسلكيًا.|راوتر عادي
*client-mode|Client Mode||وضع العميل|The router connects to a remote AP as its WAN interface and shares the connection only to its LAN ports.|يستقبل لاسلكيًا ويوزع سلكيًا.|جهاز على سطح المنزل
nat|Network Address Translation|NAT|ترجمة عناوين الشبكة|Translates private LAN addresses to the WAN address.|عنوان واحد لأجهزة كثيرة.|راوتر المنزل
*client-bridged|Client Bridged Mode||وضع العميل الجسري|The radio connects the LAN side to a remote AP; both are in the same subnet and the WAN side is unused.|بطاقة Wi-Fi خارجية لجهاز سلكي.|تلفاز بمنفذ Ethernet
subnet|Subnet||شبكة فرعية|A range of IP addresses that can communicate without routing.|مجموعة عناوين متجاورة.|192.168.1.0/24
bridge|Bridge||جسر|Connects two network segments at layer 2 so they act as one.|وصلة تجعل القسمين شبكة واحدة.|جسر بين مبنيين
*repeater|Repeater||مكرر|Regenerates a network signal in order to extend the range of the existing network infrastructure.|يعيد بث الإشارة.|جهاز في منتصف المنزل
*repeater-bridge|Repeater Bridge||جسر مكرر|A DD-WRT mode that tries to provide the same basic capability as WDS without special support from the remote AP.|مكرر على Subnet واحدة.|راوتر ثانوي 192.168.1.2
throughput|Throughput||معدل النقل الفعلي|The amount of user data delivered per second, lower than the link rate.|السرعة الحقيقية.|نحو نصف معدل الربط
wds|Wireless Distribution System|WDS|نظام توزيع لاسلكي|Connects APs to each other wirelessly.|كابل من هواء بين النقاط.|ربط مبنيين
*wds-ap|WDS with AP|WDS+AP|توزيع لاسلكي مع خدمة العملاء|A WDS mode in which APs communicate with each other and with wireless STAs (WDS repeater).|ربط وخدمة معًا.|مكرر WDS
ptp|Point-to-Point|PtP|نقطة إلى نقطة|A wireless bridge between two sites.|موقعان فقط.|LAN A ↔ LAN B
ptmp|Point-to-Multipoint|PtMP|نقطة إلى عدة نقاط|A wireless bridge from a central site to several sites.|مركز وفروع.|إدارة وثلاثة فروع
*mesh|Mesh Network||شبكة متشابكة|A multi-hop network where APs relay traffic for extended coverage and redundancy.|نقاط تتعاون ولها طرق بديلة.|منتزه كبير
*backhaul|Backhaul||وصلة خلفية|The AP-to-AP connection that carries traffic back to the wired network.|طريق بين النقاط نفسها.|راديو مخصص 5 GHz
multi-hop|Multi-hop||متعدد القفزات|Traffic passes through several APs before reaching its destination.|عدة محطات في الطريق.|AP3 → AP2 → AP1
*management-frame|Management Frame||إطار إدارة|Used to manage the BSS: probing, associating, roaming and disconnecting clients (type 0).|إدارة العضوية.|Beacon
*control-frame|Control Frame||إطار تحكم|Controls access to the medium and gives positive acknowledgment of received data (type 1).|إشارات المرور.|RTS وCTS وACK
*data-frame|Data Frame||إطار بيانات|Carries the layer 3–7 payload (type 2).|حامل البيانات.|QoS Data
type-subtype|Type / Subtype||النوع والنوع الفرعي|Two Frame Control fields that identify the frame.|فئة الإطار ووظيفته.|0 / 8 = Beacon
*msdu|MAC Service Data Unit|MSDU|وحدة بيانات خدمة MAC|The layer 3–7 payload of an 802.11 data frame.|الرسالة داخل الظرف.|0–2304 Bytes
*mpdu|MAC Protocol Data Unit|MPDU|وحدة بيانات بروتوكول MAC|A technical term for a wireless frame: header, body and trailer.|الظرف كاملًا.|Header + Body + FCS
frame-body|Frame Body||جسم الإطار|The variable-length part of the frame that carries the payload.|مكان الحمولة.|يحوي MSDU
mac-header|MAC Header||ترويسة MAC|The first part of the frame: control, duration, addresses and sequence.|بوليصة الشحن.|حتى 36 Byte
frame-control|Frame Control||حقل التحكم بالإطار|A 2-byte field holding version, type, subtype and eight flags.|بطاقة تعريف الإطار.|0x8000
duration|Duration/ID||المدة|A 2-byte field holding the time for which the medium will be occupied, in µs.|كم سيبقى الهواء محجوزًا.|290 µs في RTS
address-fields|Address 1–4||حقول العناوين|Up to four 6-byte addresses whose meaning depends on To DS and From DS.|من المرسل ومن المستلم.|Address 1 = RA
sequence-control|Sequence Control||تحكم التسلسل|A 2-byte field: 12-bit sequence number and 4-bit fragment number.|رقم الإطار ورقم الجزء.|Sequence = 945
qos-control|QoS Control||تحكم جودة الخدمة|A 2-byte field carrying the traffic priority in QoS data frames.|أولوية الحركة.|Voice قبل Background
ht-control|HT Control||تحكم HT|An optional 4-byte field introduced for 802.11n.|حقل اختياري للأجيال الحديثة.|وجوده تحدده الأعلام
to-ds|To DS / From DS||إلى/من نظام التوزيع|Two flags showing the frame direction relative to the distribution system.|اتجاه الإطار.|1/0 من STA إلى AP
retry|Retry Flag||علم إعادة الإرسال|Set to 1 when the frame is a retransmission.|«أُعيد إرساله».|نسبة عالية = مشكلة تداخل
protected|Protected Frame Flag||علم الحماية|Set to 1 when the frame body is encrypted.|«المحتوى مشفر».|بيانات شبكة WPA2
*fcs|Frame Check Sequence|FCS|تسلسل فحص الإطار|Uses a 32-bit CRC to validate the contents of the entire frame.|بصمة تكشف التلف.|0x144184ca
crc32|32-bit Cyclic Redundancy Check|CRC32|فحص تكرار دوري 32 بت|An error-detection code; it is not encryption.|حساب يكشف الخطأ.|يستخدمه FCS
*ack|Acknowledgment|ACK|إقرار|A control frame giving positive acknowledgment of received data.|«وصلتني».|بعد إطار Unicast
trailer|Trailer||ذيل الإطار|The last part of the MPDU, which holds the FCS.|نهاية الإطار.|4 Bytes
association|Association||ارتباط|The station joins the BSS after authentication and receives an AID.|الانضمام الفعلي.|Association request (0000)
reassociation|Reassociation||إعادة ارتباط|A station moves its association to another AP in the same ESS.|نقل العضوية.|عند التجوال
disassociation|Disassociation||إنهاء الارتباط|Ends the association with the AP.|خروج من الشبكة.|Subtype 1010
deauthentication|Deauthentication||إنهاء المصادقة|Ends the authentication and therefore the association.|إلغاء التعارف كله.|Subtype 1100
*passive-scan|Passive Scanning||مسح سلبي|The client radio listens on each channel for beacons sent periodically by an AP.|تنتظر الإعلان.|يستغرق وقتًا أطول
*active-scan|Active Scanning||مسح نشط|The client radio transmits a probe request and listens for a probe response from an AP.|تسأل وتنتظر الرد.|أسرع اكتشافًا
probe-request|Probe Request||طلب استكشاف|A management frame a client sends to discover networks.|«من هنا؟»|Subtype 0100
probe-response|Probe Response||رد استكشاف|The AP reply to a probe request, with its network information.|«أنا هنا».|Survey_CDW
wildcard-ssid|Wildcard SSID||اسم شبكة عام|A zero-length SSID in a probe request, meaning any network may answer.|«أي شبكة».|Tag length: 0
*beacon|Beacon||إطار إعلان|A frame APs send at a regular interval to advertise their SSIDs and synchronize the members of the service set.|نبض الشبكة.|كل 102.4 ms
*tbtt|Target Beacon Transmit Time|TBTT|الموعد المستهدف لإرسال Beacon|The time at which an AP is scheduled to send a beacon.|موعد النبضة التالية.|كل 100 TU
*beacon-interval|Beacon Interval||فترة Beacon|The time between beacons in time units; default 100 TU (102.4 ms).|المدة بين إعلانين.|0.102400 s
tu|Time Unit|TU|وحدة زمنية|1024 microseconds.|1.024 ms.|100 TU = 102.4 ms
*timestamp|Timestamp||ختم زمني|Used to keep time synchronized among stations in a BSS.|ساعة الشبكة.|8 Bytes في Beacon
*rsn|Robust Security Network|RSN|شبكة أمان متينة|The beacon element that lists the cipher and key management suites.|إعدادات الأمان.|AES (CCM) + PSK
hidden-ssid|Hidden SSID||اسم شبكة مخفي|A beacon with a zero-length SSID; not a security mechanism.|الاسم غير معلن فقط.|لقطة الشريحة 13
cipher-suite|Cipher Suite||مجموعة تشفير|The encryption algorithm required for the network.|طريقة التشفير.|AES (CCM)
wmm|Wi-Fi Multimedia|WMM|وسائط Wi-Fi المتعددة|Traffic priorities in four categories: voice, video, best effort and background.|أولوية للصوت والفيديو.|Tag 221
psk|Pre-Shared Key|PSK|مفتاح مشترك مسبقًا|Key management based on one shared password.|كلمة مرور واحدة للجميع.|شبكة المنزل WPA2-Personal
ht-vht|High / Very High Throughput|HT / VHT|إنتاجية عالية / عالية جدًا|Beacon elements for 802.11n (HT) and 802.11ac (VHT).|قدرات الجيلين 4 و5.|HT Information: Channel 149
country-code|Country Code||رمز الدولة|A beacon element that announces the regulatory domain.|أي بلد وقواعده.|US أو AU
*capability|Capability Information||معلومات القدرات|A 16-bit field showing the network type (ad-hoc or infrastructure) and supported options.|قائمة نعم/لا.|0x1431
privacy-bit|Privacy Bit||بت الخصوصية|Bit 4 of Capability Information; 1 means data protection is required.|هل الشبكة محمية؟|0x1001: ‏Privacy = 0
authentication|Authentication||مصادقة|The first exchange that establishes the identity of a station before association.|التعارف قبل الانضمام.|Subtype 1011
open-system|Open System Authentication||مصادقة النظام المفتوح|A two-frame authentication that does not check a password.|تعارف شكلي.|Algorithm 0
aid|Association Identifier|AID|معرّف الارتباط|A number the AP gives to a station when it associates.|رقم العضوية.|AID = 1
*backoff|Random Backoff Time||زمن تراجع عشوائي|A random waiting time before trying to access the channel again.|انتظار عشوائي.|3 أو 7 فترات
*rts|Request to Send|RTS|طلب إرسال|Used to gain control of the medium for the transmission of large frames.|«هل أتكلم؟»|290 µs
*cts|Clear to Send|CTS|إذن بالإرسال|Answers an RTS frame; also used by the 802.11g protection mechanism.|«تفضل».|250 µs
sifs|Short Interframe Space|SIFS|فاصل قصير بين الإطارات|The short gap between frames of the same exchange.|نفَس قصير بين إطارين.|10 أو 16 µs
*rts-threshold|RTS Threshold||عتبة RTS|The size in the network card driver above which a frame is considered large.|متى نطلب الإذن.|إطار أكبر من العتبة
nav|Network Allocation Vector|NAV|مؤقت حجز الشبكة|A countdown timer in each station that marks the medium as reserved.|عداد انتظار.|يُضبط من Duration
fragmentation|Fragmentation||تجزئة|Dividing a frame into smaller parts, each acknowledged separately.|أجزاء صغيرة بإقرار لكل جزء.|Fragment X ثم ACK X
contention-based|Contention-Based Service||خدمة تنافسية|Stations compete for the medium.|من يسبق يتكلم.|Data وNull
contention-free|Contention-Free Service||خدمة دون تنافس|The AP polls stations so they do not compete.|AP توزع الأدوار.|CF-Poll
null-frame|Null Frame||إطار فارغ|A data frame type that carries no data.|إطار بيانات بلا بيانات.|تغيير حالة توفير الطاقة
`
const chapterOf = new Map(COURSES.flatMap(c => c.chapters.flatMap(ch => ch.lessons.map(l => [l, ch.title] as const))))

export const GLOSSARY: GlossaryTerm[] = RAW.trim()
  .split('\n')
  .map(line => {
    const [rawId, en, abbr, ar, def, simple, example] = line.split('|')
    const id = rawId.replace('*', '')
    const lesson = LESSONS.find(l => l.terms.includes(id))
    if (!lesson || !example) throw new Error(`Bad glossary row: ${id}`)
    return {
      id,
      en,
      abbr: abbr || undefined,
      ar,
      category: chapterOf.get(lesson.id)!,
      def,
      simple,
      example,
      related: lesson.terms.filter(t => t !== id).slice(0, 5),
      src: lesson.definitions[0].src ?? lesson.src[0],
      lesson: lesson.id,
      extra: !rawId.startsWith('*'),
    }
  })
export const termById = Object.fromEntries(GLOSSARY.map(t => [t.id, t])) as Record<string, GlossaryTerm>
