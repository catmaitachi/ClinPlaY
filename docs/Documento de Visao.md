# ClinPlaY - Documento de Visão

## Descrição do Problema

Diversas áreas da fisioterapia enfrentam desafios relacionados à comunicação entre pacientes e fisioterapeutas, gerenciamento de tratamentos e acompanhamento do progresso dos pacientes. A falta de uma plataforma centralizada dificulta a organização das informações, o acesso a recursos educativos e a interação entre os envolvidos no processo de reabilitação.

## Descrição da Solução

A solução proposta é uma plataforma digital que conecta pacientes, fisioterapeutas e clínicas, permitindo o gerenciamento eficiente de tratamentos, exercícios e progresso dos pacientes. A plataforma oferece recursos gerenciamento de clínicas, criação e acompanhamento de tratamentos, execução de exercícios com instruções detalhadas e feedback.

## Atores

* Usuário
* Paciente
* Fisioterapeuta
* Gerente de Clínica
* Administrador do Sistema

## Requisitos Funcionais

### RF01 - O usuário deve realizar login
O usuário deve ser capaz de realizar login utilizando email e senha, além das opções de oAuth disponíveis ( Google e Facebook ).

### RF02 - O usuário deve realizar cadastro
O usuário deve ser capaz de realizar cadastro como paciente ou fisioterapeuta ( ou Administrador, a partir de um método específico, porém sujeito a validação ), cada um com suas informações específicas.

### RF03 - O usuário deve realizar logout
O usuário deve ser capaz de realizar logout do sistema, encerrando sua sessão de forma segura.

### RF04 - O usuário deve manter seu perfil
O usuário deve ser capaz de criar, visualizar e atualizar seu perfil, incluindo informações pessoais e preferências.

### RF05 - O usuário deve gerenciar seus dispositivos
O usuário deve ser capaz de visualizar dispositivos conectados à sua conta e desconectá-los, além de gerenciar suas preferências de notificação.

### RF06 - O usuário deve manter vínculos com clínicas
O usuário deve ser capaz de solicitar vínculo com clínicas, visualizar clínicas vinculadas e desvincular-se de clínicas.

### RF07 - o usuário deve gerenciar notificações
O usuário deve ser capaz de, para cada clínica vinculada, gerenciar as preferências de notificações, além de um gerenciamento geral de notificações do sistema.

### RF08 - O paciente deve visualizar tratamento
O paciente deve ser capaz de, para cada clínica vinculada, visualizar tratamentos direcionados a ele, incluindo detalhes como progressão, exercícios, fisioterapeuta responsável, entre outros.

### RF09 - O paciente deve realizar exercícios
O paciente deve ser capaz de, para cada tratamento, visualizar e realizar exercícios prescritos pelo fisioterapeuta, incluindo instruções detalhadas, vídeos explicativo, histórico de execuções e um mini-jogo de auxílio para cada exercício.

### RF10 - O paciente deve enviar feedback
O paciente deve ser capaz de enviar feedback sobre os exercícios realizados, incluindo comentários e avaliações de 0 a 5 em relação à execução.

### RF11 - O paciente deve visualizar sequência
O paciente deve ser capaz de, para cada clínica vinculada, visualizar um número de dias consecutivos que ele realizou exercícios, incentivando a continuidade do tratamento, além de visualizar um calendário com os dias que realizou exercícios.

### RF12 - O fisioterapeuta deve usar modo seguro
O fisioterapeuta deve ser capaz de ativar/desativar o modo seguro, que limita a visualização de informações sensíveis de pacientes, como dados pessoais e histórico médico, garantindo a privacidade dos pacientes.

### RF13 - O fisioterapeuta deve manter tratamentos
O fisioterapeuta deve ser capaz de criar, visualizar, atualizar e finalizar tratamentos para pacientes vinculados à clínica, incluindo detalhes como exercícios prescritos ( com objetivo e uma configuração de cada exercício ), nome, data de início e data de término, entre outros. Caso tenha permissão, o fisioterapeuta também deve ser capaz de gerenciar tratamentos de outros fisioterapeutas da clínica, incluindo a criação, visualização, atualização e finalização de tratamentos ( Esses eventos devem ser registrados no histórico da clínica ).

### RF14 - O fisioterapeuta deve manter exercícios
O fisioterapeuta deve ser capaz de solicitar a criação/edição de exercícios, ou caso tenham permissão, criar/editar/excluir exercícios, incluindo detalhes como vídeo explicativo, instruções detalhadas, configuração padrão, entre outros ( Esses eventos devem ser registrados no histórico da clínica ).

### RF15 - O gerente da clínica deve gerenciar pacientes
O gerente da clínica, ou fisioterapeuta com permissão, devem ser capazes de aprovar ou rejeitar solicitações de vínculo de pacientes, além de visualizar e gerenciar pacientes vinculados à clínica, incluindo a visualização de tratamentos, ativação/desativação de pacientes, entre outros ( Esses eventos devem ser registrados no histórico da clínica ).

### RF16 - O gerente da clínica deve gerenciar equipe
O gerente da clínica, ou fisioterapeuta com permissão, devem ser capazes de aprovar ou rejeitar solicitações de vínculo de fisioterapeutas, além de visualizar e gerenciar fisioterapeutas vinculados à clínica, incluindo a visualização de tratamentos, ativação/desativação de fisioterapeutas, permissões, entre outros ( Esses eventos devem ser registrados no histórico da clínica ).

### RF17 - O gerente da clínica deve manter a clínica
O gerente da clínica, deve ser capaz de criar, visualizar, atualizar e excluir a clínica, incluindo detalhes como nome, plano, endereço, entre outros.

### RF18 - O gerente da clínica deve visualizar histórico
O gerente da clínica, ou fisioterapeuta com permissão, deve ser capaz de visualizar o histórico de eventos da clínica, incluindo criação/atualização/exclusão de tratamentos, exercícios, pacientes e fisioterapeutas.

### RF19 - O administrador do sistema deve manter planos
O administrador do sistema deve ser capaz de criar, visualizar, atualizar e excluir planos disponíveis para clínicas, incluindo detalhes como nome, preço, limite de pacientes/fisioterapeutas, entre outros.

### RF20 - O administrador do sistema deve gerenciar usuários
O administrador do sistema deve ser capaz de visualizar e gerenciar usuários do sistema, incluindo a ativação/desativação de contas, entre outros.

### RF21 - O administrador do sistema deve gerenciar clínicas
O administrador do sistema deve ser capaz de visualizar e gerenciar clínicas, incluindo a ativação/desativação de clínicas, entre outros.

### RF22 - O administrador do sistema deve visualizar estatísticas
O administrador do sistema deve ser capaz de visualizar estatísticas gerais do sistema, incluindo número de usuários ativos, número de clínicas ativas, número de tratamentos ativos, entre outros.

### RF23 - O administrador do sistema deve manter cupons
O administrador do sistema deve ser capaz de criar, visualizar, atualizar e excluir cupons de desconto para planos de clínicas, incluindo detalhes como código do cupom, valor do desconto, validade, entre outros.

### RF24 - O administrador do sistema deve manter conselhos
O admininstrador do sistema deve ser capaz de criar, visualizar, atualizar e excluir os conselhos de fisioterapia disponíveis.

### RF25 - O administrador do sistema deve manter contratos
O adiminstrador do sistema deve ser capaz de visualizar e atualizar contratos dos usuários como termos de uso, políticas de privacidade, entre outros.

## Requisitos Não Funcionais

### RNF01 - O sistema deve recuperar dados historicos com um tempo menor que 5 segundos
O sistema deve exibir resultados frequentemente acessados em menos de 5 segundos, garantindo uma experiência de usuário satisfatória.