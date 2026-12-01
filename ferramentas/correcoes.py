import json,os,urllib.parse,shutil,zipfile
from PIL import Image
ex={e['id']:e for e in json.load(open('/home/claude/tools/dump.json'))}
inv=json.load(open('/home/claude/imgs/inv.json'))
OUT='/home/claude/imgs/correcoes';shutil.rmtree(OUT,ignore_errors=True);os.makedirs(OUT)
REF='/home/claude/out/treino/ex'
ESTILO=("Mesmo estilo de todas as outras imagens do MeuTreino: ilustração anatômica 3D em tons de cinza, fundo branco puro, "
 "homem atlético de bermuda preta e descalço, músculos principais em vermelho-alaranjado (#E8452C), sem texto, setas ou logotipos. "
 "Formato horizontal 1536x1024 com a mesma pessoa duas vezes lado a lado (esquerda = posição inicial, direita = posição final), "
 "mesmo tamanho e mesmo ângulo nas duas, e um espaço branco livre no meio da imagem.")
# id: (prioridade, o que está errado, figura esquerda, figura direita, câmera, músculos, não fazer, usar foto?)
C={
'rosca_punho_tras':('Refazer','A barra aparece na FRENTE do corpo. Neste exercício a barra fica ATRÁS das coxas.',
 'Em pé, vista de COSTAS, barra atrás das coxas, braços estendidos, palmas viradas para trás; a barra rolou até a ponta dos dedos.',
 'Mesma vista de costas: mãos fechadas e punhos dobrados para cima, levantando a barra alguns centímetros atrás das coxas; cotovelos e ombros parados.',
 'De costas (3/4 por trás), para a barra aparecer atrás das pernas.','Antebraços (flexores do punho).','Não mostre a barra na frente do corpo; não dobre os cotovelos.',1),
'remada_treno':('Refazer','Aparece uma polia/estação de cabos. O exercício é com um TRENÓ de arrastar no chão.',
 'Em pé, joelhos levemente dobrados, tronco um pouco inclinado para trás, braços estendidos à frente segurando duas alças (ou uma corda) presas a um trenó carregado com anilhas, apoiado no chão a uns 3 metros.',
 'Mesma posição das pernas, mãos puxadas até o abdômen, cotovelos para trás, escápulas juntas; o trenó um pouco mais perto.',
 'Lateral (de perfil), para ver o trenó, as alças e o tronco.','Costas (meio das costas e latíssimo).','Não use máquina de cabo nem polia; o trenó fica no chão.',1),
'subida_corda':('Refazer','A corda está presa numa máquina de polia. A corda de escalada fica pendurada do TETO/estrutura alta e vai até o chão.',
 'Corda grossa de escalada pendurada do alto até o chão; pessoa segurando a corda acima da cabeça com as duas mãos, joelhos dobrados e a corda presa entre os pés (trava dos pés).',
 'Mais alto na corda: pernas estendidas empurrando a trava dos pés, mãos avançadas mais para cima, cotovelos dobrados puxando.',
 'Frontal 3/4, mostrando a corda inteira acima e abaixo.','Latíssimo do dorso, bíceps e antebraços.','Não prenda a corda em máquina ou polia; não mostre pesos.',1),
'alcance_estrela':('Refazer','A pessoa só está parada com as mãos na cintura. O exercício é equilíbrio numa perna tocando o chão com o outro pé em várias direções.',
 'Em pé apoiado só na perna esquerda, joelho levemente dobrado, mãos na cintura; o pé direito toca o chão À FRENTE.',
 'Ainda apoiado na perna esquerda, joelho de apoio mais dobrado, o pé direito estendido tocando o chão PARA TRÁS e na diagonal, tronco firme.',
 'Frontal 3/4.','Glúteo médio e quadríceps da perna de apoio.','Não deixe os dois pés apoiados; não mostre apoio de mãos.',0),
'superman':('Refazer','As duas figuras estão quase iguais. Falta a "puxada": na direita os cotovelos devem vir até as costelas.',
 'Deitado de bruços, braços estendidos à frente, braços, peito e pernas levemente elevados do chão.',
 'Ainda com peito e pernas elevados: cotovelos dobrados e puxados para trás até perto das costelas, como numa puxada na barra, escápulas apertadas.',
 'Lateral 3/4 de cima, um pouco mais próxima (figuras maiores).','Lombar e meio das costas.','Não deixe as duas figuras iguais; não levante só a cabeça.',0),
'alonga_biceps':('Refazer','As mãos aparecem à frente do corpo. O alongamento é com as mãos entrelaçadas ATRÁS do corpo.',
 'Em pé, vista lateral, mãos entrelaçadas atrás das costas, braços estendidos para baixo.',
 'Braços estendidos elevados para trás e para cima atrás do corpo, peito aberto, tronco reto (sem inclinar para a frente).',
 'Lateral (de perfil), para ver os braços atrás do corpo.','Bíceps e parte da frente dos ombros.','Não mostre as mãos na frente do corpo.',1),
'elev_y_h':('Refazer','Os braços sobem retos para a frente (elevação frontal). Na elevação em Y os braços sobem abertos uns 30°, formando um Y.',
 'Em pé, halteres leves ao lado do corpo, palmas viradas para dentro.',
 'Braços estendidos elevados até a altura dos ombros, abertos uns 30° para fora da linha da frente (formando um Y visto de cima), polegares para cima.',
 'Frontal 3/4 levemente de cima, para ver a abertura em Y.','Ombros (parte lateral e da frente) e trapézio inferior.','Não suba os braços retos para a frente nem para os lados em T.',0),
'y_raise':('Refazer','Os braços estão abertos em T. Na elevação em Y os braços ficam estendidos ACIMA da cabeça, em diagonal, formando um Y.',
 'Deitado de bruços, testa numa toalha dobrada, braços estendidos acima da cabeça em diagonal (Y), polegares para cima, mãos no chão.',
 'Mesma posição em Y com os braços elevados alguns centímetros do chão, escápulas apertadas, pescoço neutro.',
 'Vista de cima em 3/4, por trás da cabeça, para o Y aparecer.','Ombros (parte de trás) e trapézio inferior.','Não abra os braços em T (para os lados); não levante o peito.',0),
'crucifixo_decl_h':('Refazer','O banco está INCLINADO (cabeça mais alta). No declinado a cabeça fica MAIS BAIXA que o quadril.',
 'Deitado num banco DECLINADO (cabeça mais baixa que o quadril, pernas presas no rolo de apoio), halteres acima do peito, cotovelos levemente dobrados.',
 'Braços abertos para os lados com os cotovelos levemente dobrados, alongando a parte de baixo do peito.',
 'Lateral 3/4, mostrando bem a inclinação do banco para baixo.','Peitoral (parte inferior).','Não use banco inclinado nem reto.',1),
'supino_decl_b':('Refazer','O banco aparece reto. No supino declinado a cabeça fica MAIS BAIXA que o quadril, com os pés presos nos rolos.',
 'Deitado num banco DECLINADO com suporte, pés presos nos rolos, barra estendida sobre a parte de baixo do peito.',
 'Barra descida até tocar de leve a parte de baixo do peito, cotovelos a uns 45° do tronco.',
 'Lateral 3/4, mostrando a inclinação do banco para baixo.','Peitoral (parte inferior) e tríceps.','Não use banco reto nem inclinado.',1),
'prone_t':('Refazer','As mãos estão perto da cabeça. Na elevação em T os braços ficam abertos para os lados, formando um T.',
 'Deitado de bruços, testa numa toalha dobrada, braços estendidos abertos para os lados na linha dos ombros (T), polegares para cima, mãos no chão.',
 'Mesma posição em T com os braços elevados alguns centímetros do chão, escápulas apertadas.',
 'Vista de cima em 3/4, por trás da cabeça, para o T aparecer.','Meio das costas e ombros (parte de trás).','Não deixe as mãos perto da cabeça nem em Y.',0),
'punho_el':('Refazer','A imagem não mostra o punho dobrando: o cotovelo dobra. O movimento é só do punho, com o antebraço apoiado na coxa.',
 'Sentado num banco, antebraço direito apoiado na coxa com a mão para fora do joelho, palma para cima, segurando um elástico preso sob o pé direito; punho estendido para baixo.',
 'Mesma posição: só o punho dobra para cima contra o elástico; antebraço continua apoiado na coxa.',
 'Lateral 3/4, próxima o bastante para ver o punho.','Antebraços (flexores do punho).','Não dobre o cotovelo; não tire o antebraço da coxa.',1),
'puxada_supinada':('Refazer','A pegada parece pronada e aberta. Na puxada supinada as palmas ficam viradas para o rosto, na largura dos ombros.',
 'Sentado no pulley com as coxas presas, segurando a barra reta com as palmas viradas para você (supinada), mãos na largura dos ombros, braços estendidos.',
 'Barra puxada até a parte de cima do peito, cotovelos para baixo e junto ao corpo, peito aberto.',
 'De costas 3/4, para ver as costas e as mãos.','Latíssimo do dorso e bíceps.','Não use pegada aberta nem palmas para a frente.',1),
'desenv_neutro_h':('Refazer','Os halteres estão na pegada comum (palmas para a frente). Na pegada neutra as palmas ficam viradas uma para a outra.',
 'Em pé, halteres na altura dos ombros com as palmas viradas uma para a outra (halteres paralelos), cotovelos à frente do corpo.',
 'Halteres empurrados acima da cabeça mantendo as palmas viradas uma para a outra, braços quase estendidos.',
 'Frontal 3/4.','Ombros (parte da frente) e tríceps.','Não gire os halteres para a pegada pronada.',1),
'muscle_up':('Ajuste opcional','A posição final aparece numa barra mais baixa que a da esquerda. A barra deve ser a mesma nas duas.',
 'Pendurado na barra fixa alta, pegada pronada um pouco mais fechada que na barra comum.',
 'Na MESMA barra e na mesma altura: corpo acima da barra, braços estendidos (final do mergulho), barra na altura do quadril.',
 'Lateral 3/4.','Latíssimo do dorso, tríceps e peito.','Não troque a altura nem o tipo de barra entre as figuras.',0),
'abd_infra_banco':('Ajuste opcional','As mãos estão atrás da cabeça e o quadril não sai do banco. O certo é segurar a borda do banco atrás da cabeça e tirar o quadril.',
 'Deitado no banco reto, mãos segurando a borda do banco atrás da cabeça, joelhos dobrados a 90° acima do quadril.',
 'Joelhos trazidos ao peito e quadril enrolado para cima, saindo do banco; costas altas apoiadas.',
 'Lateral.','Abdômen (parte inferior).','Não coloque as mãos atrás da cabeça; não levante o tronco como no abdominal comum.',1),
'supino_incl_neutro_h':('Ajuste opcional','Embaixo, os halteres parecem na pegada comum. Na pegada neutra as palmas ficam viradas uma para a outra o tempo todo.',
 'Banco inclinado a uns 30°, halteres ao lado do peito com as palmas viradas uma para a outra, cotovelos perto do tronco.',
 'Halteres empurrados acima do peito, ainda com as palmas viradas uma para a outra.',
 'Frontal 3/4.','Peitoral (parte superior) e tríceps.','Não gire os halteres para palmas à frente.',1),
}
yt=lambda q:'https://www.youtube.com/results?search_query='+urllib.parse.quote_plus(q)
geral=[];n=0
for k,(pri,erro,esq,dir_,cam,mus,nao,usafoto) in C.items():
    n+=1;e=ex[k];pasta=f'{OUT}/{n:02d}_{k}';os.makedirs(pasta)
    ref=''
    if usafoto and os.path.exists(f'{REF}/{k}-0.webp'):
        a,b=Image.open(f'{REF}/{k}-0.webp').convert('RGB'),Image.open(f'{REF}/{k}-1.webp').convert('RGB')
        im=Image.new('RGB',(860,280),'white');im.paste(a,(0,0));im.paste(b,(440,0));im.save(f'{pasta}/foto_referencia.jpg',quality=88)
        ref='Anexei uma FOTO REAL de referência (foto_referencia.jpg). Use para entender o equipamento, a posição e a pegada, mas NÃO copie a foto: desenhe no estilo do MeuTreino.\n'
    p=(f"Refaça a imagem do exercício \"{e['n']}\" do MeuTreino (arquivo {k}.png).\n\n"
       f"O QUE ESTAVA ERRADO: {erro}\n\n{ref}"
       f"FIGURA DA ESQUERDA (início): {esq}\n"
       f"FIGURA DA DIREITA (fim): {dir_}\n"
       f"EQUIPAMENTO: {e['eqn']}.\n"
       f"ÂNGULO DE CÂMERA: {cam}\n"
       f"MÚSCULOS EM VERMELHO: {mus} Só esses; o resto em cinza.\n"
       f"NÃO FAÇA: {nao}\n\n"
       f"ESTILO: {ESTILO}\n\n"
       f"Antes de entregar, confira se a imagem mostra exatamente o que está descrito acima. Salve como {k}.png.")
    v=(f"Vídeo para você conferir o movimento (abra no YouTube e escolha um vídeo curto de demonstração):\n"
       f"- Português: {yt(e['n']+' execução')}\n- Inglês: {yt(e['en']+' exercise form')}\n")
    open(f'{pasta}/prompt.txt','w',encoding='utf-8').write(p+'\n')
    geral.append(f"{'='*70}\n{n:02d}. {e['n']}  [{k}]  — {pri}\n{'='*70}\n{v}{'Anexe no ChatGPT: foto_referencia.jpg (na pasta '+f'{n:02d}_{k}'+')' if ref else 'Sem foto de referência: só o texto.'}\n\nPROMPT PARA COLAR NO CHATGPT:\n\n{p}\n\n")
inst=("CORREÇÕES DAS IMAGENS DO MEUTREINO\n\n"
"Das 515 imagens, 498 estão boas e já podem entrar no app. 14 precisam ser refeitas e 3 têm ajustes opcionais.\n\n"
"COMO FAZER (para cada exercício abaixo):\n"
"1. Abra uma conversa nova no ChatGPT (ou continue a mesma do lote, se ele ainda lembra do estilo).\n"
"2. Anexe a imagem referencia_estilo.png (a do estilo) e, quando houver, a foto_referencia.jpg da pasta do exercício.\n"
"3. Cole o PROMPT do exercício.\n"
"4. Confira o resultado com o que está em \"FIGURA DA ESQUERDA\" e \"FIGURA DA DIREITA\". Se ainda vier errado, responda só com a frase do \"O QUE ESTAVA ERRADO\" e peça para refazer.\n"
"5. Salve com o nome indicado (ex.: supino_decl_b.png) e me mande todas juntas num .zip.\n\n"
"Os links do YouTube são buscas prontas, para você ver o movimento se tiver dúvida. O ChatGPT não abre vídeos; quem precisa deles é você.\n\n")
open(f'{OUT}/LEIA_PRIMEIRO_correcoes.txt','w',encoding='utf-8').write(inst+''.join(geral))
shutil.copy('/home/claude/entrega/referencia_estilo.png',f'{OUT}/referencia_estilo.png')
# faltantes
falt=sorted(inv['miss'],key=lambda k:(ex[k]['grupo'],ex[k]['n']))
L=["EXERCÍCIOS QUE AINDA NÃO TÊM IMAGEM NOVA ("+str(len(falt))+")\n","Use o \"Prompt da imagem\" de cada um na planilha Exercicios_MeuTreino.xlsx (procure pelo ID). Enquanto não chegarem, o app continua com a foto atual.\n"]
g=None
for k in falt:
    if ex[k]['grupo']!=g: g=ex[k]['grupo'];L.append(f"\n{g}:")
    L.append(f"  - {k}.png  ({ex[k]['n']})")
open(f'{OUT}/faltam_130_exercicios.txt','w',encoding='utf-8').write('\n'.join(L)+'\n')
z='/home/claude/entrega/Correcoes_imagens_MeuTreino.zip'
if os.path.exists(z):os.remove(z)
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as Z:
    for r,_,fs in os.walk(OUT):
        for f in fs:Z.write(os.path.join(r,f),os.path.relpath(os.path.join(r,f),OUT))
print(n,len(falt),os.path.getsize(z))
