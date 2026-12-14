> Os espaços em preto que ficam, os quais o vídeo não consegue ocupar, devem ser ocupadas por um placeholder padrão da aplicação, o qual pode ser gerado um estudo/briefing visual de arte de forma flexível, o qual está no repositório do frontend
# Configuração no agente local

A configuração padrão de quadra pode ser padronizada na configuração do agente, possivelmente, no arquivo `config.json`, o qual é informado a proporção (_aspect_radio_, talvez), para que o agente sempre recorte nesse padrão.

# Configuração via banco de dados

Outra configuração possível para obter a proporção é a coluna `proporcao`, da tabela `camera`, que obtém o dado dinamicamente para cada câmera. O caso do dado ser herdado da configuração do agente, vai atribuir a todas as câmeras a mesma proporção.