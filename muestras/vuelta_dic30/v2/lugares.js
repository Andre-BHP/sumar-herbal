// producto, x del centro, y de la base, alto, giro en grados. Lo leen la interfaz en blanco y negro y el pintor
const M=['depuracion-de-higado','propoleo-natural','vias-respiratorias','ciclo-menstrual','revitasex','varices-circulacion','calculos-biliares','microdosis-colitis','microdosis-gastritis','microdosis-artritis','microdosis-diabetes','microdosis-hipertension']
export const L={
c1:{
portada:[['microdosis-relax',612,792,430],['antioxidante-13-1',822,752,352],['desodorante-de-coco-stick-40g',968,778,300],['cannabidiol-full-spectrum-1000mg',1150,756,338],['aromazen-lavanda-cbd',1332,786,232]],
portada_m:[['antioxidante-13-1',246,716,236],['aromazen-lavanda-cbd',362,722,142],['microdosis-relax',310,738,262]],
patio:[...M.slice(0,7).map((s,i)=>[s,728+i*102+(i%2)*9,664-(i%3)*5,190+(i*37%3)*4]),...[M[7],M[8]].map((s,i)=>[s,704+i*138,742+(i%2)*6,226]),...[M[9],M[10],M[11]].map((s,i)=>[s,1192+i*92,734+(i%2)*10,222-i*4]),['microdosis-relax',1016,806,396]],
producto:[['antioxidante-13-1',430,836,740]],
bolsa:[['microdosis-relax',150,470,270],['desodorante-de-coco-stick-40g',352,482,300],['antioxidante-13-1',560,474,318]],
panel:[['lubrisex-natural',96,470,196],['lubrisex-natural',134,476,196],['vias-respiratorias',206,472,186],['microdosis-colitis',290,478,186],['depuracion-de-higado',478,472,164],['depuracion-de-higado',552,476,164],['cannabidiol-full-spectrum-1000mg',744,474,196],['antioxidante-13-1',822,478,196],['microdosis-relax',906,472,166],['aromazen-lavanda-cbd',1078,473,112],['desodorante-de-coco-stick-40g',1140,478,160],['antioxidante-13-1',1276,473,184],['microdosis-relax',1348,478,158]]},
c2:{
portada:[['aromazen-lavanda-cbd',292,560,300],['cannabidiol-full-spectrum-100mg',716,420,262],['microdosis-relax',1004,852,330],['desodorante-de-coco-roll-on-60g',1290,470,230],['revitalizador-13-1',1236,850,238]],
portada_m:[['aromazen-lavanda-cbd',86,420,196],['microdosis-relax',300,612,214]],
patio:[['aromazen-canela-cbd',214,690,330],['aromazen-lavanda-cbd',560,612,330],['aromazen-menta-cbd',900,716,330],['aromazen-romero-cbd',1226,640,330]],
producto:[['aromazen-romero-cbd',1010,800,640]],
bolsa:[['microdosis-relax',1030,470,300],['desodorante-de-coco-stick-40g',1206,700,280],['antioxidante-13-1',1360,452,310]],
panel:[['lubrisex-natural',690,392,150],['lubrisex-natural',720,396,150],['vias-respiratorias',776,394,142],['microdosis-colitis',842,398,142]]},
c3:{
portada:[['crema-corporal-humectante-250g',742,560,440,-14],['microdosis-relax',1010,470,300,9],['revitalizador-13-1',1240,640,326,-5],['aromazen-menta-cbd',930,804,190,68],['unguento-analgesico-cbd',1130,862,176,0],['cannabidiol-full-spectrum-1000mg',1382,356,300,17]],
portada_m:[['microdosis-relax',262,684,230,9],['crema-corporal-humectante-250g',104,746,300,-11],['unguento-analgesico-cbd',322,752,112,0]],
patio:[['crema-corporal-humectante-250g',204,716,440,-7],['desodorante-de-coco-stick-40g',556,520,290,6],['desodorante-de-coco-roll-on-60g',790,812,290,-12],['unguento-analgesico-cbd',1006,424,216,0],['lubrisex-natural',1336,760,320,24]],
producto:[['unguento-analgesico-cbd',400,790,580,0]],
bolsa:[['microdosis-relax',260,560,300,-9],['desodorante-de-coco-stick-40g',450,650,300,5],['antioxidante-13-1',640,560,330,14]],
panel:[['lubrisex-natural',560,470,210,-4],['lubrisex-natural',606,474,210,3],['vias-respiratorias',690,470,200,0],['microdosis-colitis',790,474,200,5]]}}
