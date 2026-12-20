import { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  ArrowLeft, Copy, Check, RotateCcw, Send, MessageCircle, User, Bot, FileText, Download, Sparkles, Loader2
} from 'lucide-react';
import { type PetitionTemplate, UF_LIST } from '@/lib/legal-data';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

// Map placeholder keys to friendly questions and input types
interface FieldMeta {
  question: string;
  placeholder: string;
  type: 'text' | 'textarea' | 'date' | 'number' | 'select_uf' | 'currency' | 'select_airline' | 'select_operadora' | 'select_assistencia';
  tip?: string;
  autoFillKey?: string; // key to auto-fill another field (e.g. CNPJ)
}

// Known CNPJs for common companies
const AIRLINE_CNPJS: Record<string, string> = {
  'LATAM Airlines Brasil': '33.937.681/0001-78',
  'GOL Linhas Aéreas': '07.575.651/0001-59',
  'Azul Linhas Aéreas': '09.296.295/0001-60',
  'Outra companhia': '',
};

const OPERADORA_CNPJS: Record<string, string> = {
  'Vivo (Telefônica)': '02.558.157/0001-62',
  'Claro (América Móvil)': '40.432.544/0001-47',
  'TIM': '04.206.050/0001-80',
  'Oi': '76.535.764/0001-43',
  'Outra operadora': '',
};

const FIELD_MAP: Record<string, FieldMeta> = {
  // === DADOS PESSOAIS ===
  'NOME COMPLETO': { question: 'Qual o seu nome completo?', placeholder: 'Ex: João da Silva Santos', type: 'text' },
  'NOME': { question: 'Qual o seu nome completo?', placeholder: 'Ex: João da Silva Santos', type: 'text' },
  'CPF': { question: 'Qual o seu CPF?', placeholder: 'Ex: 123.456.789-00', type: 'text' },
  'ESTADO CIVIL': { question: 'Qual o seu estado civil?', placeholder: 'Ex: solteiro(a), casado(a)', type: 'text' },
  'ENDEREÇO COMPLETO': { question: 'Qual o seu endereço completo (com CEP)?', placeholder: 'Rua, nº, bairro, cidade - UF, CEP', type: 'text' },
  'ENDEREÇO': { question: 'Qual o seu endereço?', placeholder: 'Rua, nº, bairro, cidade - UF', type: 'text' },
  'ASSINATURA': { question: 'Qual nome deve constar na assinatura da petição?', placeholder: 'Seu nome completo', type: 'text' },

  // === LOCALIDADE / FORO ===
  'COMARCA': { question: 'Em qual cidade você vai entrar com a ação?', placeholder: 'Ex: São Paulo', type: 'text', tip: 'Geralmente é a cidade onde você mora ou onde o fato aconteceu.' },
  'COMARCA/UF': { question: 'Em qual cidade e estado você vai entrar com a ação?', placeholder: 'Ex: São Paulo/SP', type: 'text' },
  'UF': { question: 'Qual o estado (UF)?', placeholder: 'Ex: SP', type: 'select_uf' },
  'CIDADE': { question: 'Qual a cidade?', placeholder: 'Ex: São Paulo', type: 'text' },

  // === DATAS E HORÁRIOS ===
  'DATA': { question: 'Qual a data do acontecimento? (ou a data de hoje, se for a data da petição)', placeholder: 'Ex: 11/03/2026', type: 'text' },
  'DATA DA COMPRA': { question: 'Quando você comprou o produto?', placeholder: 'Ex: 15/01/2026', type: 'text' },
  'DATA DO CANCELAMENTO': { question: 'Quando a empresa cancelou o serviço/voo?', placeholder: 'Ex: 05/03/2026', type: 'text' },
  'HORÁRIO': { question: 'Qual era o horário do acontecimento?', placeholder: 'Ex: 14h30', type: 'text' },
  'HORÁRIO PREVISTO': { question: 'Qual era o horário previsto de partida do voo?', placeholder: 'Ex: 08h00', type: 'text' },
  'HORÁRIO REAL': { question: 'A que horas o voo realmente decolou?', placeholder: 'Ex: 13h47', type: 'text' },

  // === VALORES ===
  'VALOR': { question: 'Qual o valor envolvido em R$?', placeholder: 'Ex: 1.500,00', type: 'text' },
  'VALOR_CAUSA': { question: 'Qual o valor total da causa em R$?', placeholder: 'Ex: 15.000,00', type: 'text', tip: 'Some todos os pedidos (danos materiais + morais + restituição).' },
  'VALOR_MORAL': { question: 'Quanto você deseja pedir de indenização por danos morais (R$)?', placeholder: 'Ex: 10.000,00', type: 'text', tip: 'No JEC, o limite é 40 salários mínimos (~R$ 56.480 em 2026).' },
  'VALOR PASSAGEM': { question: 'Quanto custou a passagem aérea (R$)?', placeholder: 'Ex: 1.847,00', type: 'text' },
  'VALOR_PASSAGEM': { question: 'Quanto custou a passagem aérea (R$)?', placeholder: 'Ex: 1.847,00', type: 'text' },
  'VALOR_MATERIAL': { question: 'Quanto gastou com alimentação, transporte e hospedagem por conta do problema (R$)?', placeholder: 'Ex: 350,00', type: 'text' },
  'VALOR_CESSANTES': { question: 'Teve prejuízo financeiro direto (ex: perdeu compromisso de trabalho)? Quanto (R$)?', placeholder: 'Ex: 2.000,00 (deixe 0 se não se aplica)', type: 'text' },
  'VALOR_CONTEÚDO': { question: 'Qual o valor estimado dos itens que estavam na bagagem (R$)?', placeholder: 'Ex: 3.000,00', type: 'text' },
  'VALOR_EMERGENCIA': { question: 'Quanto gastou com compras emergenciais (roupas, higiene) por causa do extravio (R$)?', placeholder: 'Ex: 500,00', type: 'text' },
  'VALOR COBRADO': { question: 'Qual o valor que foi cobrado indevidamente (R$)?', placeholder: 'Ex: 450,00', type: 'text' },
  'VALOR CONTRATADO': { question: 'Qual o valor que você realmente contratou/deveria pagar (R$)?', placeholder: 'Ex: 79,90/mês', type: 'text' },
  'VALOR FRAUDE': { question: 'Qual o valor total das transações fraudulentas (R$)?', placeholder: 'Ex: 2.300,00', type: 'text' },
  'VALOR IPTU': { question: 'Qual o valor do IPTU cobrado (R$)?', placeholder: 'Ex: 3.500,00', type: 'text' },
  'VALOR CORRETO': { question: 'Qual o valor que você entende ser o correto (R$)?', placeholder: 'Ex: 1.800,00', type: 'text' },
  'VALOR x 2': { question: 'Qual o valor a ser devolvido em dobro (R$)?', placeholder: 'Ex: 900,00 (o sistema dobrará)', type: 'text' },
  'VALOR_TOTAL x 2': { question: 'Qual o valor total de todas as cobranças indevidas (R$)?', placeholder: 'Ex: 1.200,00', type: 'text' },
  'VALOR/mês': { question: 'Quanto é cobrado por mês (R$)?', placeholder: 'Ex: 49,90', type: 'text' },

  // === COMPANHIAS AÉREAS (select com auto-CNPJ) ===
  'COMPANHIA AÉREA': { question: 'Qual a companhia aérea?', placeholder: 'Selecione a companhia', type: 'select_airline', autoFillKey: 'CNPJ' },
  'GOL/LATAM/AZUL LINHAS AÉREAS S.A.': { question: 'Qual a companhia aérea?', placeholder: 'Selecione a companhia', type: 'select_airline', autoFillKey: 'CNPJ' },
  'Nº VOO': { question: 'Qual o número do voo? (ex: LA3457, G3 1234)', placeholder: 'Ex: LA3457', type: 'text' },
  'NÚMERO DO VOO': { question: 'Qual o número do voo? (ex: LA3457, G3 1234)', placeholder: 'Ex: LA3457', type: 'text' },
  'TRECHO': { question: 'Qual era o trecho do voo (origem → destino)?', placeholder: 'Ex: Guarulhos (GRU) → Galeão (GIG)', type: 'text' },
  'ORIGEM': { question: 'De qual aeroporto/cidade saiu o voo?', placeholder: 'Ex: Guarulhos (GRU)', type: 'text' },
  'DESTINO': { question: 'Para qual aeroporto/cidade era o voo?', placeholder: 'Ex: Galeão (GIG)', type: 'text' },
  'ORIGEM]-[DESTINO': { question: 'Qual o trecho do voo? (origem-destino)', placeholder: 'Ex: GRU-GIG', type: 'text' },
  'ATRASO EM HORAS': { question: 'Quantas horas o voo atrasou?', placeholder: 'Ex: 5', type: 'text' },
  'X': { question: 'Quantas horas de atraso?', placeholder: 'Ex: 5', type: 'text' },
  'Y': { question: 'Quantos minutos de atraso (além das horas)?', placeholder: 'Ex: 47', type: 'text' },
  'ITENS PRINCIPAIS': { question: 'Quais eram os principais itens dentro da bagagem?', placeholder: 'Ex: notebook, roupas, medicamentos, documentos', type: 'textarea' },
  'DIAS': { question: 'Há quantos dias o problema ocorreu / quantos dias de incapacidade?', placeholder: 'Ex: 7', type: 'text' },
  'PRESTOU/NÃO PRESTOU': { question: 'A companhia ofereceu assistência (alimentação, hotel, transporte) durante a espera?', placeholder: 'Selecione', type: 'select_assistencia' },

  // === EMPRESA RÉ (genérico) ===
  'CNPJ': { question: 'Qual o CNPJ da empresa contra quem você está entrando com a ação?', placeholder: 'Ex: 12.345.678/0001-90', type: 'text', tip: 'Você pode encontrar o CNPJ no site da Receita Federal ou no contrato/nota fiscal.' },
  'ENDEREÇO DA RÉ': { question: 'Qual o endereço da empresa (ré)?', placeholder: 'Endereço da sede ou filial', type: 'text' },
  'CONCESSIONÁRIA DE ENERGIA': { question: 'Qual a concessionária de energia da sua região?', placeholder: 'Ex: Enel, CPFL, Light, Energisa', type: 'text' },
  'CONCESSIONÁRIA': { question: 'Qual a concessionária (de água ou energia)?', placeholder: 'Ex: Sabesp, Enel, Copasa, Cedae', type: 'text' },
  'LOJA/FABRICANTE': { question: 'Qual a loja ou fabricante do produto?', placeholder: 'Ex: Magazine Luiza, Samsung, Apple', type: 'text' },

  // === CARTÃO DE CRÉDITO / BANCOS ===
  'BANCO/EMISSOR': { question: 'Qual o banco ou emissor do seu cartão?', placeholder: 'Ex: Nubank, Itaú, Bradesco, Inter', type: 'text' },
  'BANCO/ADMINISTRADORA': { question: 'Qual o banco ou administradora do cartão?', placeholder: 'Ex: Nubank, Itaú, Bradesco', type: 'text' },
  'BANCO': { question: 'Qual o banco envolvido?', placeholder: 'Ex: Nubank, Itaú, Bradesco', type: 'text' },
  'BANDEIRA': { question: 'Qual a bandeira do cartão?', placeholder: 'Ex: Visa, Mastercard, Elo', type: 'text' },
  'XXXX': { question: 'Quais os últimos 4 dígitos do cartão?', placeholder: 'Ex: 7890', type: 'text' },
  'ESTABELECIMENTO': { question: 'Em qual estabelecimento apareceu a compra suspeita?', placeholder: 'Ex: Uber, iFood, loja virtual', type: 'text' },
  'ESTORNOU PARCIALMENTE / NÃO ESTORNOU / NEGOU CONTESTAÇÃO': { question: 'O banco estornou o valor? O que aconteceu?', placeholder: 'Ex: Não estornou e negou a contestação', type: 'text' },
  'INSS/SALÁRIO': { question: 'O desconto foi no benefício INSS ou no salário?', placeholder: 'Ex: INSS / Salário', type: 'text' },
  'MÊS/ANO': { question: 'Em qual mês e ano apareceu a cobrança?', placeholder: 'Ex: Janeiro/2026', type: 'text' },
  'SERVIÇO/ASSINATURA': { question: 'Qual serviço ou assinatura foi cobrado?', placeholder: 'Ex: seguro vida, proteção premium', type: 'text' },

  // === TELEFONIA / INTERNET ===
  'OPERADORA': { question: 'Qual a operadora de telefonia/internet?', placeholder: 'Selecione a operadora', type: 'select_operadora', autoFillKey: 'CNPJ' },
  'VIVO/CLARO/TIM/OI': { question: 'Qual a operadora?', placeholder: 'Selecione a operadora', type: 'select_operadora', autoFillKey: 'CNPJ' },
  'PLANO CONTRATADO': { question: 'Qual plano você contratou originalmente?', placeholder: 'Ex: Controle 15GB, Pós 50GB', type: 'text' },
  'PLANO ORIGINAL': { question: 'Qual era o seu plano original antes da alteração?', placeholder: 'Ex: Controle 8GB por R$ 49,90', type: 'text' },
  'PLANO ATUAL': { question: 'Para qual plano foi alterado sem sua autorização?', placeholder: 'Ex: Pós 15GB por R$ 89,90', type: 'text' },
  'MESES': { question: 'Quantos meses de fidelização foram impostos?', placeholder: 'Ex: 12', type: 'text' },

  // === PRODUTO / CONSUMO ===
  'PRODUTO': { question: 'Qual o produto com problema?', placeholder: 'Ex: Smartphone Galaxy S24, Geladeira Brastemp', type: 'text' },
  'OBJETO': { question: 'O que foi roubado/furtado?', placeholder: 'Ex: celular iPhone 15, bicicleta', type: 'text' },

  // === CRIMINAL ===
  'NOME DO QUERELADO': { question: 'Qual o nome completo da pessoa que você quer processar?', placeholder: 'Nome completo da pessoa', type: 'text' },
  'QUALIFICAÇÃO SE CONHECIDA': { question: 'Você sabe mais dados dessa pessoa? (CPF, profissão, nacionalidade...)', placeholder: 'Ex: brasileiro, CPF 111.222.333-44, comerciante', type: 'text', tip: 'Se não souber, pode deixar "qualificação desconhecida".' },
  'ENDEREÇO DO QUERELADO': { question: 'Sabe o endereço dessa pessoa?', placeholder: 'Endereço completo (se conhecido)', type: 'text', tip: 'Se não souber, escreva "endereço desconhecido".' },
  'TRANSCRIÇÃO DA AMEAÇA': { question: 'Copie aqui as palavras exatas da ameaça que você recebeu:', placeholder: 'Transcreva exatamente o que foi dito ou escrito', type: 'textarea' },
  'NÚMERO': { question: 'Qual o número do Boletim de Ocorrência (BO)?', placeholder: 'Ex: 123/2026', type: 'text', tip: 'Encontra no BO registrado na delegacia.' },
  'NOME DO AGRESSOR': { question: 'Qual o nome do agressor?', placeholder: 'Nome completo', type: 'text' },
  'NOME 1': { question: 'Qual o nome da 1ª testemunha?', placeholder: 'Nome completo', type: 'text' },
  'TEL1': { question: 'Qual o telefone da 1ª testemunha?', placeholder: '(11) 99999-0000', type: 'text' },
  'NOME 2': { question: 'Tem uma 2ª testemunha? Qual o nome? (pode pular se não tiver)', placeholder: 'Nome completo ou "não há"', type: 'text' },
  'TEL2': { question: 'Telefone da 2ª testemunha:', placeholder: '(11) 99999-0000 ou "N/A"', type: 'text' },
  'DESCREVER LESÕES': { question: 'Descreva as lesões que você sofreu:', placeholder: 'Ex: hematomas no braço esquerdo, corte no lábio superior', type: 'textarea' },
  'DESCREVER A IMPUTAÇÃO FALSA': { question: 'O que foi afirmado falsamente sobre você?', placeholder: 'Descreva o que a pessoa disse de mentira', type: 'textarea' },
  'PROVAS': { question: 'Quais provas você tem? (prints, gravações, testemunhas, documentos...)', placeholder: 'Ex: prints de WhatsApp, vídeo de câmera de segurança', type: 'textarea' },
  'DESCREVER DEFEITO': { question: 'Descreva o problema/defeito do produto:', placeholder: 'Ex: parou de ligar após 3 meses de uso', type: 'textarea' },

  // === GOLPE PIX / ESTELIONATO ===
  'DADOS CONHECIDOS: nome, perfil, chave PIX, telefone': { question: 'Quais dados você tem do golpista? (nome, perfil em rede social, chave PIX, telefone...)', placeholder: 'Tudo o que conseguir informar', type: 'textarea' },
  'CHAVE PIX': { question: 'Qual a chave PIX usada no golpe?', placeholder: 'CPF, e-mail, telefone ou chave aleatória', type: 'text' },
  'NOME / DADOS CONHECIDOS': { question: 'Quais dados você tem do perseguidor? (nome, perfis em redes sociais, endereço...)', placeholder: 'Tudo o que souber', type: 'textarea' },

  // === SERVIÇOS PÚBLICOS ===
  'PREFEITURA/MUNICÍPIO': { question: 'Qual o município/prefeitura envolvida?', placeholder: 'Ex: Prefeitura de São Paulo', type: 'text' },
  'EXERCÍCIO': { question: 'Qual o ano do tributo que está sendo cobrado indevidamente?', placeholder: 'Ex: 2025', type: 'text' },
  'MESES SEM DÉBITO': { question: 'Há quantos meses você está sem débitos / em dia com as contas?', placeholder: 'Ex: 3 meses', type: 'text' },

  // === VIZINHANÇA ===
  'APT/CASA': { question: 'É apartamento ou casa?', placeholder: 'Ex: Apartamento / Casa', type: 'text' },

  // === DESCREVER FATOS (usados inline nos templates) ===
  'DESCREVER DANOS: mala quebrada, itens danificados': { question: 'Descreva os danos na bagagem:', placeholder: 'Ex: mala com rodinha quebrada, zíper arrebentado, notebook trincado', type: 'textarea' },
  'DESCREVER MODUS OPERANDI: link falso, WhatsApp clonado, falso funcionário de banco, etc.': { question: 'Como aconteceu o golpe? Descreva passo a passo:', placeholder: 'Ex: recebi uma ligação de alguém se passando por funcionário do banco...', type: 'textarea' },
  'DESCREVER TARIFAS': { question: 'Quais tarifas estão sendo cobradas indevidamente?', placeholder: 'Ex: tarifa de manutenção de conta, tarifa de cadastro', type: 'text' },

  // === NOVOS CAMPOS DOS TEMPLATES COMPLETOS ===
  'TRANSCRIÇÃO DA OFENSA': { question: 'Transcreva as palavras ofensivas que foram ditas/escritas:', placeholder: 'Copie exatamente o que foi dito ou escrito', type: 'textarea' },
  'DESCREVA O FATO OFENSIVO IMPUTADO': { question: 'O que foi dito sobre você que ofendeu sua reputação?', placeholder: 'Descreva o fato ofensivo que foi afirmado publicamente', type: 'textarea' },
  'TESTEMUNHAS OU PÚBLICO': { question: 'Quem presenciou o fato? (testemunhas ou público)', placeholder: 'Ex: colegas de trabalho, vizinhos, seguidores em rede social', type: 'text' },
  'DESCREVA O CONTEXTO DA OFENSA': { question: 'Em que contexto aconteceu a ofensa?', placeholder: 'Ex: durante discussão no trabalho, em comentário público no Instagram', type: 'textarea' },
  'LOCAL DO FATO': { question: 'Onde aconteceu o fato?', placeholder: 'Endereço ou descrição do local', type: 'text' },
  'DESCREVA COMO OCORREU O FURTO': { question: 'Como aconteceu o furto? Descreva as circunstâncias:', placeholder: 'Ex: arrombaram o carro estacionado, furtaram no transporte público', type: 'textarea' },
  'NOME DA EMPRESA': { question: 'Qual o nome da empresa?', placeholder: 'Razão social ou nome fantasia', type: 'text' },
  'DESCREVA O SERVIÇO CONTRATADO': { question: 'Qual serviço você contratou?', placeholder: 'Ex: reforma de banheiro, curso de inglês, mudança', type: 'text' },
  'DESCREVA O QUE ACONTECEU': { question: 'O que aconteceu com o serviço? Conte os detalhes:', placeholder: 'Descreva o problema: não fizeram, fizeram errado, atrasaram...', type: 'textarea' },
  'PRODUTO OU SERVIÇO': { question: 'Qual produto ou serviço você comprou?', placeholder: 'Ex: celular, sofá, pacote de viagem', type: 'text' },
  'DESCREVA O QUE FOI ANUNCIADO NA PROPAGANDA': { question: 'O que a propaganda/anúncio prometia?', placeholder: 'Ex: "celular à prova d\'água", "entrega em 24h"', type: 'textarea' },
  'DESCREVA A DIFERENÇA ENTRE O ANUNCIADO E O RECEBIDO': { question: 'Qual a diferença entre o que foi anunciado e o que você recebeu?', placeholder: 'Ex: produto veio com cor diferente, qualidade muito inferior ao anunciado', type: 'textarea' },
  'DESCREVA O QUE ESTÁ SENDO COBRADO': { question: 'O que está sendo cobrado indevidamente?', placeholder: 'Ex: serviço que não contratei, dívida já paga, valor acima do combinado', type: 'textarea' },
  'PERÍODO DAS COBRANÇAS': { question: 'Qual o período das cobranças indevidas?', placeholder: 'Ex: janeiro a março de 2026', type: 'text' },
  'DESCREVA OS FATOS: hidrômetro com defeito, cobrança por estimativa sem medição, taxa de esgoto sem rede coletora, cobrança após mudança de titularidade, etc.': { question: 'Descreva o motivo da cobrança ser indevida:', placeholder: 'Ex: o hidrômetro está com defeito e marcando consumo excessivo', type: 'textarea' },
  'DESCREVA O MOTIVO DA COBRANÇA INDEVIDA': { question: 'Qual o motivo da cobrança ser indevida?', placeholder: 'Ex: serviço não contratado, reajuste sem aviso, roaming não autorizado', type: 'textarea' },
  'DIFERENÇA': { question: 'Qual a diferença entre o valor cobrado e o contratado (R$)?', placeholder: 'Ex: 150,00', type: 'text' },
  'TRIBUTO — IPVA, taxa de licenciamento, etc.': { question: 'Qual o tributo cobrado indevidamente?', placeholder: 'Ex: IPVA, taxa de licenciamento, DPVAT', type: 'text' },
  'MARCA/MODELO DO VEÍCULO': { question: 'Qual a marca e modelo do veículo?', placeholder: 'Ex: Fiat Argo 1.0 2023', type: 'text' },
  'PLACA': { question: 'Qual a placa do veículo?', placeholder: 'Ex: ABC1D23', type: 'text' },
  'ANO DO VEÍCULO': { question: 'Qual o ano do veículo?', placeholder: 'Ex: 2023', type: 'text' },
  'DESCREVA O MOTIVO: veículo vendido antes do fato gerador, isenção por deficiência, base de cálculo acima da tabela FIPE, bitributação por mudança de estado, veículo roubado/furtado, etc.': { question: 'Por que você considera a cobrança indevida?', placeholder: 'Ex: vendi o veículo antes do início do ano, tenho isenção por deficiência', type: 'textarea' },
  'ADMINISTRADORA DO CONSÓRCIO': { question: 'Qual a administradora do consórcio?', placeholder: 'Ex: Bradesco Consórcios, Porto Seguro', type: 'text' },
  'BEM — veículo, imóvel, etc.': { question: 'Qual o bem do consórcio?', placeholder: 'Ex: automóvel, imóvel, moto', type: 'text' },
  'QUANTIDADE DE PARCELAS PAGAS': { question: 'Quantas parcelas você já pagou?', placeholder: 'Ex: 24', type: 'text' },
  'VALOR TOTAL PAGO': { question: 'Qual o valor total que você já pagou no consórcio (R$)?', placeholder: 'Ex: 48.000,00', type: 'text' },
  'OPERADORA DE PLANO DE SAÚDE': { question: 'Qual a operadora do plano de saúde?', placeholder: 'Ex: Unimed, Amil, SulAmérica, Hapvida', type: 'text' },
  'DATA DE ADESÃO': { question: 'Desde quando você tem o plano?', placeholder: 'Ex: março/2020', type: 'text' },
  'PROCEDIMENTO / EXAME / CIRURGIA / INTERNAÇÃO': { question: 'Qual procedimento foi negado pelo plano?', placeholder: 'Ex: ressonância magnética do joelho, cirurgia bariátrica', type: 'text' },
  'DIAGNÓSTICO / CID': { question: 'Qual o diagnóstico médico (ou CID)?', placeholder: 'Ex: Hérnia de disco (M51), Ansiedade (F41)', type: 'text' },
  'MOTIVO DA NEGATIVA': { question: 'Qual motivo o plano deu para negar?', placeholder: 'Ex: procedimento não previsto no rol da ANS, carência não cumprida', type: 'text' },
  'BANCO / FINANCEIRA': { question: 'Qual banco ou financeira?', placeholder: 'Ex: Bradesco, Santander, BV Financeira', type: 'text' },
  'VALOR FINANCIADO': { question: 'Qual o valor total financiado (R$)?', placeholder: 'Ex: 45.000,00', type: 'text' },
  'BEM FINANCIADO': { question: 'Qual bem foi financiado?', placeholder: 'Ex: Honda Civic 2024, apartamento', type: 'text' },
  'QUANTIDADE DE PARCELAS': { question: 'Quantas parcelas no total?', placeholder: 'Ex: 48', type: 'text' },
  'VALOR DA PARCELA': { question: 'Qual o valor de cada parcela (R$)?', placeholder: 'Ex: 1.200,00', type: 'text' },
  'DESCREVA AS CLÁUSULAS ABUSIVAS — juros acima da média de mercado, capitalização indevida, tarifas não informadas (TAC, TEC), seguro prestamista obrigatório, etc.': { question: 'Quais abusividades você identificou no contrato?', placeholder: 'Ex: juros muito acima da média, cobraram tarifa de cadastro sem avisar', type: 'textarea' },
  'NOME DO RESPONSÁVEL PELO DANO': { question: 'Quem causou o dano ao veículo?', placeholder: 'Nome da pessoa ou empresa responsável', type: 'text' },
  'CPF/CNPJ DO RÉU': { question: 'Qual o CPF ou CNPJ do responsável?', placeholder: 'CPF ou CNPJ', type: 'text' },
  'DESCREVA O QUE ACONTECEU — colisão, queda de objeto, buraco na via, estacionamento, vandalismo, etc.': { question: 'O que causou o dano ao veículo?', placeholder: 'Ex: outro carro bateu no estacionamento, buraco na via danificou a roda', type: 'textarea' },
  'DESCREVA OS DANOS — amassado, para-choque quebrado, vidro trincado, etc.': { question: 'Quais danos o veículo sofreu?', placeholder: 'Ex: porta traseira amassada, para-choque quebrado', type: 'textarea' },
  'VALOR DO REPARO': { question: 'Qual o custo do reparo conforme orçamentos (R$)?', placeholder: 'Ex: 3.500,00', type: 'text' },
  'NOME DO RESPONSÁVEL': { question: 'Quem é o responsável pelo dano?', placeholder: 'Nome da pessoa ou empresa', type: 'text' },
  'ENDEREÇO DO IMÓVEL': { question: 'Qual o endereço do imóvel afetado?', placeholder: 'Endereço completo', type: 'text' },
  'DESCREVA O QUE ACONTECEU — infiltração do vizinho, obra irregular, queda de árvore, vandalismo, falha de serviço público, etc.': { question: 'O que causou o dano à propriedade?', placeholder: 'Ex: infiltração vinda do apartamento de cima, obra irregular do vizinho', type: 'textarea' },
  'DESCREVA OS DANOS — parede com mofo, piso danificado, fiação comprometida, etc.': { question: 'Quais danos a propriedade sofreu?', placeholder: 'Ex: parede mofada, piso estufado, teto com goteira', type: 'textarea' },
  'NOME DO LOCATÁRIO': { question: 'Qual o nome completo do inquilino (locatário)?', placeholder: 'Nome completo', type: 'text' },
  'CPF DO LOCATÁRIO': { question: 'Qual o CPF do inquilino?', placeholder: 'Ex: 123.456.789-00', type: 'text' },
  'DATA DO CONTRATO': { question: 'Quando o contrato de locação foi assinado?', placeholder: 'Ex: 01/01/2024', type: 'text' },
  'VALOR DO ALUGUEL': { question: 'Qual o valor mensal do aluguel (R$)?', placeholder: 'Ex: 1.500,00', type: 'text' },
  'DATA DO PRIMEIRO ATRASO': { question: 'Desde quando o inquilino está inadimplente?', placeholder: 'Ex: junho/2025', type: 'text' },
  'QUANTIDADE DE MESES EM ATRASO': { question: 'Quantos meses de aluguel estão em atraso?', placeholder: 'Ex: 4', type: 'text' },
  'VALOR TOTAL DEVIDO': { question: 'Qual o valor total dos aluguéis em atraso (R$)?', placeholder: 'Ex: 6.000,00', type: 'text' },
  'DATA DA NOTIFICAÇÃO': { question: 'Quando você notificou o inquilino?', placeholder: 'Ex: 15/01/2026', type: 'text' },
  'FATO': { question: 'Descreva o que aconteceu nesta data:', placeholder: 'Ex: o perseguidor apareceu no meu trabalho', type: 'text' },
  'ANO': { question: 'Qual o ano?', placeholder: 'Ex: 2025', type: 'text' },
};

// Known CNPJ databases for auto-fill
const CNPJ_DATABASES: Record<string, Record<string, string>> = {
  select_airline: AIRLINE_CNPJS,
  select_operadora: OPERADORA_CNPJS,
};

// Extract all [PLACEHOLDER] from template text
function extractPlaceholders(template: string): string[] {
  const regex = /\[([A-ZÀ-Ú0-9\s\/\-:,\.ºª]+)\]/g;
  const found = new Set<string>();
  let match;
  while ((match = regex.exec(template)) !== null) {
    const key = match[1].trim();
    if (key === '' || key === ' ' || key === '  ') continue;
    found.add(key);
  }
  return Array.from(found);
}

function getFieldMeta(key: string): FieldMeta {
  if (FIELD_MAP[key]) return FIELD_MAP[key];

  const lower = key.toLowerCase();

  // Descriptive fields → textarea with human question
  if (lower.includes('descrever') || lower.includes('descreva') || lower.includes('fato') || lower.includes('modus') || lower.includes('relato'))
    return { question: `Conte com suas palavras o que aconteceu (${key.toLowerCase()}):`, placeholder: 'Descreva detalhadamente...', type: 'textarea' };

  // Dates
  if (lower.includes('data'))
    return { question: `Quando isso aconteceu?`, placeholder: 'DD/MM/AAAA', type: 'text' };

  // Values / money
  if (lower.includes('valor') || lower.includes('r$'))
    return { question: `Qual o valor em R$?`, placeholder: 'Ex: 1.000,00', type: 'text' };

  // Names
  if (lower.includes('nome'))
    return { question: `Qual o nome da pessoa?`, placeholder: 'Nome completo', type: 'text' };

  // Addresses
  if (lower.includes('endereço') || lower.includes('endereco'))
    return { question: `Qual o endereço?`, placeholder: 'Rua, nº, bairro, cidade-UF', type: 'text' };

  // Numbers / protocols
  if (lower.includes('número') || lower.includes('numero') || lower.includes('nº') || lower.includes('protocolo'))
    return { question: `Qual o número/protocolo?`, placeholder: 'Informe o número', type: 'text' };

  // Telefone
  if (lower.includes('tel') || lower.includes('telefone'))
    return { question: `Qual o telefone?`, placeholder: '(11) 99999-0000', type: 'text' };

  // Generic fallback — still friendly
  const readable = key.charAt(0) + key.slice(1).toLowerCase();
  return { question: `Informe: ${readable}`, placeholder: `Preencha aqui`, type: 'text' };
}

interface ChatMessage {
  role: 'bot' | 'user';
  content: string;
}

interface PetitionBuilderProps {
  template: PetitionTemplate;
  onBack: () => void;
  onReset: () => void;
}

export const PetitionBuilder = ({ template, onBack, onReset }: PetitionBuilderProps) => {
  const { t } = useLanguage();
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [inputValue, setInputValue] = useState('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isComplete, setIsComplete] = useState(false);
  const [copied, setCopied] = useState(false);
  const [phase, setPhase] = useState<'questions' | 'observations' | 'reviewing' | 'done'>('questions');
  const [observations, setObservations] = useState('');
  const [revisedPetition, setRevisedPetition] = useState<string | null>(null);
  const [isReviewing, setIsReviewing] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  const placeholders = useMemo(() => extractPlaceholders(template.template), [template]);
  const fields = useMemo(() => placeholders.map(p => ({ key: p, ...getFieldMeta(p) })), [placeholders]);

  // Initialize first question
  useEffect(() => {
    if (fields.length > 0 && chatHistory.length === 0) {
      setChatHistory([
        { role: 'bot', content: `📋 Vou montar sua petição "${template.title}". Preciso de algumas informações. Vamos lá!` },
        { role: 'bot', content: fields[0].question + (fields[0].tip ? `\n💡 ${fields[0].tip}` : '') },
      ]);
    }
  }, [fields, template.title]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  useEffect(() => {
    if (!isComplete) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [currentStep, isComplete]);

  const currentField = fields[currentStep];

  const handleSubmitAnswer = () => {
    const value = inputValue.trim();
    if (!value && currentField) return;
    if (!currentField) return;

    const newAnswers = { ...answers, [currentField.key]: value };

    // Auto-fill CNPJ if this field has autoFillKey and the selected company has a known CNPJ
    if (currentField.autoFillKey) {
      const db = CNPJ_DATABASES[currentField.type];
      if (db && db[value]) {
        newAnswers[currentField.autoFillKey] = db[value];
      }
    }

    setAnswers(newAnswers);

    const newHistory: ChatMessage[] = [
      ...chatHistory,
      { role: 'user', content: value },
    ];

    // Find next step, skipping auto-filled fields
    let nextStep = currentStep + 1;
    while (nextStep < fields.length && newAnswers[fields[nextStep].key]) {
      // Add a bot message noting it was auto-filled
      newHistory.push({ role: 'bot', content: `✅ ${fields[nextStep].question}\n🤖 Preenchido automaticamente: ${newAnswers[fields[nextStep].key]}` });
      nextStep++;
    }

    if (nextStep >= fields.length) {
      newHistory.push({ role: 'bot', content: '✅ Ótimo, todas as informações foram preenchidas!' });
      newHistory.push({ role: 'bot', content: '📝 Agora você pode adicionar **observações, detalhes extras ou particularidades** do seu caso que não foram cobertos pelas perguntas. A IA vai revisar a petição e incorporar essas informações.\n\n💡 Se não tiver nada a acrescentar, pode pular esta etapa.' });
      setChatHistory(newHistory);
      setPhase('observations');
    } else {
      const nextField = fields[nextStep];
      newHistory.push({
        role: 'bot',
        content: nextField.question + (nextField.tip ? `\n💡 ${nextField.tip}` : ''),
      });
      setChatHistory(newHistory);
      setCurrentStep(nextStep);
    }

    setInputValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmitAnswer();
    }
  };

  const filledTemplate = useMemo(() => {
    let text = template.template;
    Object.entries(answers).forEach(([key, value]) => {
      const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text.replace(new RegExp(`\\[${escaped}\\]`, 'g'), value);
    });
    return text;
  }, [answers, template.template]);

  const displayPetition = revisedPetition || filledTemplate;

  const handleAIReview = async () => {
    if (!observations.trim()) {
      // Skip AI review, go straight to done
      setChatHistory(prev => [
        ...prev,
        { role: 'user', content: '(sem observações adicionais)' },
        { role: 'bot', content: '✅ Pronto! Sua petição foi montada com sucesso. Revise abaixo e copie!' },
      ]);
      setPhase('done');
      setIsComplete(true);
      return;
    }

    setChatHistory(prev => [
      ...prev,
      { role: 'user', content: observations },
      { role: 'bot', content: '🤖 Analisando suas observações e revisando a petição com IA... Aguarde um momento.' },
    ]);
    setPhase('reviewing');
    setIsReviewing(true);

    try {
      const { data, error } = await supabase.functions.invoke('review-petition', {
        body: {
          petition: filledTemplate,
          observations: observations,
          templateTitle: template.title,
        },
      });

      if (error) throw error;

      if (data?.revisedPetition) {
        setRevisedPetition(data.revisedPetition);
        setChatHistory(prev => [
          ...prev,
          { role: 'bot', content: '✅ Petição revisada com sucesso! As suas observações foram incorporadas ao texto. Revise abaixo e copie!' },
        ]);
      } else {
        throw new Error('Resposta vazia da IA');
      }
    } catch (err: any) {
      console.error('AI review error:', err);
      const errorMsg = err?.message || 'Erro ao revisar a petição';
      toast.error(errorMsg);
      setChatHistory(prev => [
        ...prev,
        { role: 'bot', content: `⚠️ Não foi possível revisar com IA: ${errorMsg}. A petição original está disponível abaixo.` },
      ]);
    } finally {
      setIsReviewing(false);
      setPhase('done');
      setIsComplete(true);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(displayPetition);
    setCopied(true);
    toast.success('Petição copiada!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([displayPetition], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `peticao-${template.key}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Petição baixada!');
  };

  const totalSteps = fields.length + 1; // +1 for observations
  const progressPct = fields.length > 0 ? Math.round(((isComplete ? totalSteps : currentStep) / totalSteps) * 100) : 0;

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2 flex-wrap">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="w-4 h-4" /></Button>
        <Button variant="ghost" size="sm" onClick={onReset}><RotateCcw className="w-4 h-4 mr-1" /> Recomeçar</Button>
        <div className="flex-1" />
        <Badge variant="secondary">{progressPct}% concluído</Badge>
      </div>

      {/* Template info */}
      <Card className="border-primary/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-primary" />
            Montando: {template.title}
          </CardTitle>
          <div className="flex flex-wrap gap-1.5 mt-1">
            {template.articles.map(a => <Badge key={a} variant="secondary" className="text-[10px]">{a}</Badge>)}
          </div>
        </CardHeader>
      </Card>

      {/* Progress bar */}
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-primary rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${progressPct}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Chat area */}
      <Card className="border-muted">
        <CardContent className="p-0">
          <div className="max-h-[45vh] overflow-y-auto p-4 space-y-3">
            <AnimatePresence>
              {chatHistory.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'bot' && (
                    <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-3.5 h-3.5 text-primary" />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground rounded-br-md'
                        : 'bg-muted text-foreground rounded-bl-md'
                    }`}
                  >
                    {msg.content}
                  </div>
                  {msg.role === 'user' && (
                    <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-3.5 h-3.5 text-secondary-foreground" />
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
            {isReviewing && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-center py-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Revisando com IA...
                </div>
              </motion.div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input area — Questions phase */}
          {phase === 'questions' && currentField && (
            <div className="border-t p-3">
              {currentField.type === 'select_uf' ? (
                <div className="flex gap-2">
                  <Select value={inputValue} onValueChange={setInputValue}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Selecione o estado" />
                    </SelectTrigger>
                    <SelectContent>
                      {UF_LIST.map(uf => (
                        <SelectItem key={uf} value={uf}>{uf}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button size="icon" onClick={handleSubmitAnswer} disabled={!inputValue}>
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              ) : currentField.type === 'select_airline' ? (
                <div className="flex gap-2">
                  <Select value={inputValue} onValueChange={setInputValue}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Selecione a companhia aérea" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.keys(AIRLINE_CNPJS).map(name => (
                        <SelectItem key={name} value={name}>{name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button size="icon" onClick={handleSubmitAnswer} disabled={!inputValue}>
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              ) : currentField.type === 'select_operadora' ? (
                <div className="flex gap-2">
                  <Select value={inputValue} onValueChange={setInputValue}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Selecione a operadora" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.keys(OPERADORA_CNPJS).map(name => (
                        <SelectItem key={name} value={name}>{name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button size="icon" onClick={handleSubmitAnswer} disabled={!inputValue}>
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              ) : currentField.type === 'select_assistencia' ? (
                <div className="flex gap-2">
                  <Select value={inputValue} onValueChange={setInputValue}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="A companhia prestou assistência?" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NÃO PRESTOU">Não prestou nenhuma assistência</SelectItem>
                      <SelectItem value="PRESTOU PARCIALMENTE">Prestou parcialmente (só alimentação, por ex.)</SelectItem>
                      <SelectItem value="PRESTOU">Prestou assistência completa</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button size="icon" onClick={handleSubmitAnswer} disabled={!inputValue}>
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              ) : currentField.type === 'textarea' ? (
                <div className="flex gap-2">
                  <Textarea
                    ref={inputRef as React.RefObject<HTMLTextAreaElement>}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={currentField.placeholder}
                    className="flex-1 min-h-[60px] max-h-[120px]"
                  />
                  <Button size="icon" className="self-end" onClick={handleSubmitAnswer} disabled={!inputValue.trim()}>
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    ref={inputRef as React.RefObject<HTMLInputElement>}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={currentField.placeholder}
                    className="flex-1"
                  />
                  <Button size="icon" onClick={handleSubmitAnswer} disabled={!inputValue.trim()}>
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              )}
              <p className="text-[10px] text-muted-foreground mt-1">
                Pergunta {currentStep + 1} de {fields.length} — Enter para enviar
              </p>
            </div>
          )}

          {/* Input area — Observations phase */}
          {phase === 'observations' && (
            <div className="border-t p-3 space-y-3">
              <Textarea
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder="Ex: o voo atrasou por causa de manutenção, tenho prints do painel do aeroporto. Também perdi uma reunião importante de trabalho que valia R$ 5.000. A atendente foi grosseira e debochou da situação..."
                className="min-h-[100px] max-h-[200px]"
              />
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setObservations('');
                    handleAIReview();
                  }}
                >
                  Pular etapa
                </Button>
                <Button
                  size="sm"
                  onClick={handleAIReview}
                  disabled={!observations.trim()}
                  className="gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Revisar com IA
                </Button>
              </div>
              <p className="text-[10px] text-muted-foreground">
                💡 Adicione qualquer detalhe relevante: circunstâncias, provas extras, prejuízos não mencionados, etc.
              </p>
            </div>
          )}

          {/* Reviewing phase — just spinner, handled above */}
        </CardContent>
      </Card>

      {/* Result */}
      {isComplete && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                Petição {revisedPetition ? 'Revisada pela IA' : 'Pronta'}
                {revisedPetition && (
                  <Badge variant="secondary" className="text-[10px] gap-1">
                    <Sparkles className="w-3 h-3" /> IA
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative">
                <pre className="whitespace-pre-wrap text-sm bg-muted/50 p-4 rounded-lg border max-h-[50vh] overflow-y-auto font-mono leading-relaxed">
                  {displayPetition}
                </pre>
                <div className="absolute top-2 right-2 flex gap-1">
                  <Button size="sm" variant="secondary" onClick={handleCopy}>
                    {copied ? <Check className="w-3 h-3 mr-1" /> : <Copy className="w-3 h-3 mr-1" />}
                    {copied ? 'Copiado!' : 'Copiar'}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={handleDownloadTxt}>
                    <Download className="w-3 h-3 mr-1" /> .txt
                  </Button>
                </div>
              </div>

              {revisedPetition && (
                <div className="mt-3 p-3 rounded-lg bg-primary/5 border border-primary/20">
                  <p className="text-xs text-muted-foreground">
                    ✨ Esta petição foi aprimorada pela IA com base nas suas observações. Sempre revise o texto final antes de protocolar.
                  </p>
                </div>
              )}

              <div className="mt-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                <p className="text-xs text-destructive font-medium">⚠️ {t('legal.disclaimer')}</p>
                {template.branch === 'criminal' && (
                  <p className="text-xs text-destructive mt-1">🔴 {t('legal.criminalWarning')}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </motion.div>
  );
};
