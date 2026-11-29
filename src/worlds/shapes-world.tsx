import { usePlay } from '../app/context'
import { ShapePattern } from './shape-pattern'
import { ShapePlay } from './shapes'
import { ShapePuzzle } from './shape-puzzle'

/** Shape Playground: what is shown depends on the mode chosen in the toolbar. */
export function Shapes() {
  const { preferences } = usePlay()
  switch (preferences.shapeMode) {
    case 'match':
      return <ShapePuzzle key="match" mode="match" />
    case 'build':
      return <ShapePuzzle key="build" mode="build" />
    case 'pattern':
      return <ShapePattern key="pattern" />
    case 'count':
      return <ShapePlay key="count" counting />
    default:
      return <ShapePlay key={preferences.shapePlace} />
  }
}
