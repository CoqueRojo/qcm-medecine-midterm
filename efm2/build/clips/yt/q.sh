#!/bin/bash
# q.sh : films every key written in queue.txt, one after the other, then copies it (key|number|name)
cd /tmp/w/yt; while true; do l=$(grep -v '^#' queue.txt | head -1); [ -z "$l" ] && { sleep 10; continue; }; k=${l%%|*}; r=${l#*|}; n=${r%%|*}; m=${r#*|}; sed -i "s/^$k|/#$k|/" queue.txt; ./run.sh $k > out/$k.log 2>&1; ./deliver.sh $k $n "$m" > out/$k.dl 2>&1; echo "$k done $(date +%H:%M)" >> queue.log; done
