import primary from './catalog.json' with {type:'json'}
import studies from './studies.json' with {type:'json'}
export default [...primary,...studies]
