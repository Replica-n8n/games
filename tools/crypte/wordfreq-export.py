# Exporte les fréquences du français de wordfreq (données CC BY-SA 4.0, voir donnees/LISEZMOI.md).
# Usage : python wordfreq-export.py  ->  donnees/frequences-fr.tsv (rang, mot, fréquence zipf)
# Seule étape en Python : le reste des outils lit ce fichier.
import sys
import wordfreq

N = 50000
with open('donnees/frequences-fr.tsv', 'w', encoding='utf-8', newline='\n') as f:
    f.write('# wordfreq %s, liste "large" du français, %d premiers mots. Données CC BY-SA 4.0 (Robyn Speer et al.)\n'
            % (__import__('importlib.metadata').metadata.version('wordfreq'), N))
    for i, w in enumerate(wordfreq.top_n_list('fr', N, wordlist='large')):
        f.write('%d\t%s\t%.2f\n' % (i, w, wordfreq.zipf_frequency(w, 'fr', wordlist='large')))
print('ok', file=sys.stderr)
