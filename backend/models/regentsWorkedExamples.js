const tex = String.raw;

function example(id, title, prompt, steps, table, graph, fractionBars) {
  return {
    id, title, text: prompt, table, graph, fractionBars,
    steps: steps.map(([title, equations, note]) => ({ title, equations: [equations].flat().filter(Boolean), note })),
  };
}

module.exports = {
  'algebra-i-equations': [
    example('linear-equation', 'Solve an equation with parentheses', tex`Solve \(5(x-3)=3x+3\).`, [
      ['Distribute the 5', tex`5\cdot x-5\cdot3=3x+3`, 'The 5 multiplies both terms inside the parentheses.'],
      ['Simplify and subtract the variable term', [tex`5x-15=3x+3`, tex`5x-15-3x=3x+3-3x`, tex`2x-15=3`]],
      ['Undo subtraction', [tex`2x-15+15=3+15`, tex`2x=18`], 'Add 15 to both sides.'],
      ['Divide by the coefficient', tex`\frac{2x}{2}=\frac{18}{2}\quad\Longrightarrow\quad x=9`],
      ['Check both sides', [tex`5(9-3)=5(6)=30`, tex`3(9)+3=27+3=30`], 'Both original sides equal 30.'],
    ]),
    example('example', 'Solve an inequality with a negative coefficient', tex`Solve \(-3x+4>13\).`, [
      ['Subtract 4 from both sides', [tex`-3x+4-4>13-4`, tex`-3x>9`]],
      ['Divide by −3 and reverse the inequality', [tex`\frac{-3x}{-3}<\frac{9}{-3}`, tex`x<-3`], 'Dividing by a negative reverses the order of two numbers.'],
      ['Test a number below the boundary', tex`-3(-4)+4=12+4=16>13`, 'The boundary itself gives 13, so it is excluded from this strict inequality.'],
    ]),
    example('fraction', 'Clear fractions before solving an equation', tex`Solve \(\frac{x}{4}+\frac16=\frac23\).`, [
      ['Choose a number all three denominators divide', [tex`6:\ 4\nmid6`, tex`12:\ 4\mid12,\ 6\mid12,\ 3\mid12`], 'Start at the largest denominator, 6. Check 6 and then 12. The first number divisible by 4, 6, and 3 is 12.'],
      ['Multiply every term on both sides by 12', [tex`12\cdot\frac{x}{4}+12\cdot\frac16=12\cdot\frac23`, tex`3x+2=8`], 'Divide 12 by each denominator and multiply by its numerator.'],
      ['Isolate x and check in the original equation', [tex`3x=6\quad\Rightarrow\quad x=2`, tex`\frac24+\frac16=\frac36+\frac16=\frac46=\frac23`]],
    ]),
  ],
  'algebra-i-functions': [
    example('slope', 'Build a line from two points', tex`Find the line through \((1,3)\) and \((4,9)\).`, [
      ['Find the rise and run in the same order', [tex`\Delta y=9-3=6`, tex`\Delta x=4-1=3`, tex`m=\frac{\Delta y}{\Delta x}=\frac63=2`], 'Moving right 3 units increases the height by 6 units.'],
      ['Use the slope and the first point', [tex`y=2x+b`, tex`3=2(1)+b`, tex`b=3-2=1`]],
      ['Check the second point', tex`y=2x+1,\qquad 2(4)+1=9`],
    ]),
    example('example', 'Find where two lines intersect', tex`Find the point on both \(y=2x+1\) and \(y=-x+7\).`, [
      ['Set the heights equal', tex`2x+1=-x+7`, 'At an intersection, the same x-value produces the same y-value in both equations.'],
      ['Collect x terms and constants', [tex`2x+x+1=7`, tex`3x=7-1=6`, tex`x=\frac63=2`]],
      ['Find the shared height', [tex`y=2(2)+1=5`, tex`y=-2+7=5`]],
      ['Write the point', tex`(x,y)=(2,5)`],
    ]),
    example('exponential', 'Model repeated percentage growth', 'A club starts with 80 members and grows by 10% each year. Model its size and predict it after two years.', [
      ['Combine the original amount with its increase', tex`100\%+10\%=110\%=1.10`],
      ['Apply the same factor each year', [tex`f(0)=80`, tex`f(1)=80(1.10)=88`, tex`f(2)=88(1.10)=96.8`], 'The second increase is 10% of 88 because the starting amount changed.'],
      ['Use an exponent to count the multiplications', tex`f(t)=80(1.10)^t`, 'The model predicts about 97 members after two years.'],
    ]),
    example('elimination', 'Eliminate a variable by adding equations', tex`Solve \(x+2y=10\) and \(-x+y=2\).`, [
      ['Add the left sides and add the right sides', tex`(x+2y)+(-x+y)=10+2`, 'The x terms cancel because their coefficients are opposites.'],
      ['Solve the remaining equation', tex`3y=12\quad\Rightarrow\quad y=4`],
      ['Substitute 4 and check both original equations', [tex`x+2(4)=10\ \Rightarrow\ x=2`, tex`2+2(4)=10,\quad -2+4=2`]],
    ]),
    example('shading', 'Test a point against two inequalities', tex`Which side of \(y=x-1\) belongs to \(y\ge x-1\)? Is \((0,0)\) also in \(y<4\)?`, [
      ['Draw the boundaries', [tex`y=x-1\quad\text{solid}`, tex`y=4\quad\text{dashed}`], 'The first inequality includes equality. The second is strict.'],
      ['Test the origin against both rules', [tex`0\ge0-1=-1`, tex`0<4`], 'Both are true. The solution region is above or on the slanted boundary and below the horizontal boundary.'],
    ]),
    example('price-system', 'Write and verify a system for two prices', 'Two sandwiches and one juice cost $19. One sandwich and two juices cost $17. Find each price.', [
      ['Write one equation for each purchase', [tex`2s+j=19`, tex`s+2j=17`]],
      ['Double the first equation and subtract the second', tex`(4s+2j)-(s+2j)=38-17\quad\Rightarrow\quad3s=21`],
      ['Find both prices and verify each total', [tex`s=7,\quad j=19-2(7)=5`, tex`2(7)+5=19,\quad7+2(5)=17`], 'The first coordinate is the sandwich price. The second is the juice price.'],
    ]),
  ],
  'algebra-i-quadratics': [
    example('example', 'Find factors and zeros', tex`Factor \(x^2-7x+12\) and find its zeros.`, [
      ['Read the two targets from the expression', [tex`m+n=-7`, tex`mn=12`], 'The x coefficient gives the sum. The constant gives the product. Both numbers must be negative to have a positive product and a negative sum.'],
      ['Compare the factor pairs of 12', [tex`-1+(-12)=-13`, tex`-2+(-6)=-8`, tex`-3+(-4)=-7`]],
      ['Write and check the factors', [tex`x^2-7x+12=(x-3)(x-4)`, tex`x^2-4x-3x+12=x^2-7x+12`]],
      ['Set each factor to zero', [tex`x-3=0\ \Rightarrow\ x=3`, tex`x-4=0\ \Rightarrow\ x=4`]],
    ]),
    example('vertex', 'Locate a vertex from the squared term', tex`Find the vertex of \(y=(x-2)^2-5\).`, [
      ['Find the input that makes the square zero', [tex`x-2=0`, tex`x=2`], 'A real square is at least zero, so this input gives the smallest height.'],
      ['Substitute to get the height', tex`y=(2-2)^2-5=0-5=-5`],
      ['Pair x and y', tex`\text{vertex}=(2,-5)`],
    ]),
    example('projectile', 'Find the peak and landing time from standard form', tex`Graph the usable part of \(h(t)=-t^2+2t+8\), with \(t\ge0\). Find the peak and landing time.`, [
      ['Use the leading coefficient and linear coefficient for the axis', tex`t=\frac{-b}{2a}=\frac{-2}{2(-1)}=1`],
      ['Evaluate the maximum height on the axis', tex`h(1)=-1+2+8=9`],
      ['Set height equal to zero to find the landing', [tex`-(t-4)(t+2)=0`, tex`t=4\quad\text{or}\quad t=-2`], 'Use t = 4 because negative time is outside the physical domain. Plot the start, peak, and landing to sketch the curve.'],
    ], null, { kind: 'quadratic', coefficients: [-1, 2, 8], domain: [0, 4], points: [[0, 8], [1, 9], [4, 0]], caption: 'The graph starts at (0, 8), reaches (1, 9), and lands at (4, 0).' }),
    example('increasing', 'Read increasing and decreasing intervals from the vertex', tex`Where is \(y=(x-1)^2-2\) increasing?`, [
      ['Find the turning point', tex`x-1=0\Rightarrow x=1,\qquad y=-2`],
      ['Read the right branch from left to right', tex`f(2)=-1,\quad f(3)=2,\quad f(4)=7`, 'The outputs increase to the right of x=1. The open increasing interval is (1, ∞).'],
    ], null, { kind: 'quadratic', coefficients: [1, -2, -1], points: [[1,-2],[2,-1],[3,2],[4,7]], caption: 'The right-hand branch rises as x moves away from 1.' }),
    example('center', 'Compare the mean and median after an outlier', 'Replace 15 with 55 in the sorted list 3, 5, 7, 10, 15. What happens to the center?', [
      ['Find the middle position', tex`\frac{5+1}{2}=3`, 'The third value stays 7 in both lists, so the median stays 7.'],
      ['Compare the sums and divide by the count', [tex`\frac{3+5+7+10+15}{5}=\frac{40}{5}=8`, tex`\frac{3+5+7+10+55}{5}=\frac{80}{5}=16`], 'The 40-point increase in the sum raises the mean by 8.'],
    ]),
  ],
  'algebra-ii-exponents-complex': [
    example('example', 'Read all three parts of a rational exponent', tex`Evaluate \(16^{-3/4}\) exactly.`, [
      ['Use the negative sign to take the reciprocal', tex`16^{-3/4}=\frac{1}{16^{3/4}}`],
      ['Read 4 as the root index and 3 as the power', tex`16^{3/4}=(\sqrt[4]{16})^3`],
      ['Find the fourth root', [tex`2^4=2\cdot2\cdot2\cdot2=16`, tex`\sqrt[4]{16}=2`]],
      ['Cube the root and take its reciprocal', [tex`2^3=8`, tex`16^{-3/4}=\frac{1}{8}`]],
    ]),
    example('complex-product', 'Multiply two complex numbers', tex`Simplify \((2+i)(3-i)\).`, [
      ['Multiply each term in the first factor by each term in the second', [tex`(2+i)(3-i)=2(3)+2(-i)+i(3)+i(-i)`, tex`=6-2i+3i-i^2`]],
      ['Combine the imaginary terms and replace the square', [tex`-2i+3i=i`, tex`-i^2=-(-1)=1`], 'By definition, the square of i is −1.'],
      ['Write the real part first', tex`6+i+1=7+i`],
    ]),
    example('complex-cycle', 'Reduce a high power of i', tex`Simplify \(i^{23}\).`, [
      ['Find the repeating group of four', tex`i^2=-1,\quad i^3=-i,\quad i^4=1`],
      ['Split the exponent into groups of four', tex`23=4(5)+3`],
      ['Evaluate the remaining power', tex`i^{23}=(i^4)^5 i^3=1^5(-i)=-i`],
    ]),
  ],
  'algebra-ii-functions': [
    example('example', 'Average rate of change for a square-root function', tex`Find the average rate of change of \(f(x)=\sqrt{x+9}\) from \(x=0\) to \(x=7\).`, [
      ['Evaluate the starting input, x = 0', [tex`f(0)=\sqrt{0+9}`, tex`f(0)=\sqrt{9}=3`], 'The +9 comes from the function rule. The square root is 3 because 3 squared is 9.'],
      ['Evaluate the ending input, x = 7', [tex`f(7)=\sqrt{7+9}`, tex`f(7)=\sqrt{16}=4`], 'The square root is 4 because 4 squared is 16.'],
      ['Subtract the heights and the inputs', [tex`\Delta y=f(7)-f(0)=4-3=1`, tex`\Delta x=7-0=7`], 'Go from the starting point (0, 3) to the ending point (7, 4). Use end minus start in both differences.'],
      ['Divide rise by run', [tex`\frac{\Delta y}{\Delta x}=\frac{4-3}{7-0}`, tex`=\frac{1}{7}`], 'The output rose by 1 over 7 input units. The fraction is the slope of the line connecting the two points.'],
    ], { caption: 'The two endpoints', headers: ['Endpoint', tex`Input \(x\)`, tex`Output \(f(x)\)`], rows: [['Start', '0', '3'], ['End', '7', '4']], afterStep: 2 }, {
      kind: 'square-root', coefficients: [1, -9, 0], points: [[0, 3], [7, 4]], connect: true,
      caption: 'The dashed line connects (0, 3) and (7, 4). Its rise is 1 and its run is 7.',
    }),
    example('inverse', 'Reverse a linear function', tex`Find the inverse of \(g(x)=3x-6\).`, [
      ['Name the original output y', tex`y=3x-6`],
      ['Undo subtracting 6', [tex`y+6=3x-6+6`, tex`y+6=3x`]],
      ['Undo multiplying by 3', tex`\frac{y+6}{3}=x`],
      ['Use x as the input to the inverse', tex`g^{-1}(x)=\frac{x+6}{3}`, 'The old output becomes the new input.'],
      ['Check the reversal with a number', [tex`g(5)=3(5)-6=9`, tex`g^{-1}(9)=\frac{9+6}{3}=5`]],
    ]),
    example('intercepts', 'Read an intercept in context', tex`A tank has \(V(t)=24-2t\) liters of water until empty, with time \(t\) in minutes. When is it empty?`, [
      ['Find the starting amount', tex`V(0)=24-2(0)=24\ \text{liters}`],
      ['Set the amount of water equal to zero', [tex`24-2t=0`, tex`24=2t`, tex`t=12`]],
      ['Interpret the coordinates', tex`(0,24)\quad\text{and}\quad(12,0)`, 'The tank starts with 24 liters and is empty after 12 minutes.'],
    ]),
  ],
  'algebra-ii-quadratics-systems': [
    example('square', 'Complete the square to solve a quadratic', tex`Solve \(x^2+6x+5=0\).`, [
      ['Move the constant to the right', tex`x^2+6x=-5`],
      ['Find and add the number that makes a square', [tex`\left(\frac62\right)^2=3^2=9`, tex`x^2+6x+9=-5+9`], 'Half of 6 is 3. Squaring (x + 3) produces both the 6x term and the new constant 9.'],
      ['Rewrite the square and take both roots', [tex`(x+3)^2=4`, tex`x+3=2\quad\text{or}\quad x+3=-2`]],
      ['Subtract 3 from both possibilities', tex`x=2-3=-1\quad\text{or}\quad x=-2-3=-5`],
    ]),
    example('example', 'Find both intersections of a line and a parabola', tex`Find the points on both \(y=x^2+2\) and \(y=x+4\).`, [
      ['Set the two heights equal', tex`x^2+2=x+4`],
      ['Subtract x and 4 from both sides', tex`x^2-x+(2-4)=0\quad\Rightarrow\quad x^2-x-2=0`],
      ['Factor and set each factor to zero', [tex`(-2)(1)=-2,\qquad-2+1=-1`, tex`(x-2)(x+1)=0`, tex`x=2\quad\text{or}\quad x=-1`]],
      ['Substitute each x into the line', [tex`y=2+4=6\quad\Rightarrow\quad(2,6)`, tex`y=-1+4=3\quad\Rightarrow\quad(-1,3)`]],
      ['Check the parabola gives both heights', [tex`2^2+2=6`, tex`(-1)^2+2=3`]],
    ]),
    example('complex-roots', 'Use the quadratic formula when the discriminant is negative', tex`Solve \(x^2-4x+13=0\).`, [
      ['Read the coefficients and find the discriminant', [tex`a=1,\quad b=-4,\quad c=13`, tex`b^2-4ac=(-4)^2-4(1)(13)=16-52=-36`]],
      ['Substitute into the quadratic formula', tex`x=\frac{-(-4)\pm\sqrt{-36}}{2(1)}=\frac{4\pm6i}{2}`],
      ['Divide each term by 2', tex`x=2+3i\quad\text{or}\quad x=2-3i`],
    ]),
  ],
  'algebra-ii-polynomials': [
    example('grouping', 'Factor by grouping', tex`Factor \(x^3+3x^2-9x-27\) completely.`, [
      ['Group the first pair and the last pair', tex`(x^3+3x^2)+(-9x-27)`],
      ['Factor each pair and look for the shared binomial', [tex`x^2(x+3)-9(x+3)`, tex`(x+3)(x^2-9)`], 'Factoring −9 from the last pair leaves x + 3.'],
      ['Factor the difference of squares', [tex`x^2-9=x^2-3^2=(x-3)(x+3)`, tex`(x+3)^2(x-3)`]],
    ]),
    example('example', 'Connect repeated factors to a graph', tex`Find the zeros and describe how \(P(x)=(x-2)^2(x+3)\) behaves there.`, [
      ['Find where each factor becomes zero', [tex`x-2=0\Rightarrow x=2`, tex`x+3=0\Rightarrow x=-3`]],
      ['Compare signs near x = 2', [tex`P(1)=(-1)^2(4)=4>0`, tex`P(3)=(1)^2(6)=6>0`], 'The square keeps the same sign on both sides, so the graph touches and turns at (2, 0).'],
      ['Compare signs near x = −3', [tex`P(-4)=(-6)^2(-1)=-36<0`, tex`P(-2)=(-4)^2(1)=16>0`], 'The factor x + 3 changes sign, so the graph crosses at (−3, 0).'],
      ['Read the end behavior from the leading term', tex`x^2\cdot x=x^3`, 'A positive cubic falls to the left and rises to the right.'],
    ], null, {
      kind: 'polynomial', coefficients: [1, -1, -8, 12], points: [[-3, 0], [2, 0]],
      caption: 'The graph crosses at (−3, 0) and turns at (2, 0).',
    }),
    example('remainder', 'Use the divisor to find the remainder', tex`Divide \(P(x)=x^3-4x+2\) by \(x+2\). Find the remainder.`, [
      ['Find the zero of the divisor', tex`x+2=0\Rightarrow x=-2`],
      ['Evaluate the polynomial at that number', [tex`P(-2)=(-2)^3-4(-2)+2`, tex`P(-2)=-8+8+2=2`], 'The remainder theorem uses −2 because that makes the divisor zero.'],
    ]),
  ],
  'algebra-ii-rational-radical': [
    example('example', 'Check roots after squaring a radical equation', tex`Solve \(\sqrt{x+2}=x\).`, [
      ['Record the restrictions from the original equation', [tex`x+2\ge0\Rightarrow x\ge-2`, tex`\sqrt{x+2}\ge0\Rightarrow x\ge0`], 'The radicand must be nonnegative. The right side also has to match a nonnegative square root.'],
      ['Square both sides and move every term left', [tex`(\sqrt{x+2})^2=x^2`, tex`x+2=x^2`, tex`x^2-x-2=0`]],
      ['Factor to find candidates', [tex`x^2-x-2=(x-2)(x+1)`, tex`x=2\quad\text{or}\quad x=-1`]],
      ['Substitute both candidates into the original equation', [tex`x=2:\quad\sqrt{2+2}=\sqrt4=2`, tex`x=-1:\quad\sqrt{-1+2}=\sqrt1=1\ne-1`], 'The only solution is 2. Squaring made the signs indistinguishable, so −1 appeared as an extra candidate.'],
    ]),
    example('rational-equation', 'Clear fractions while preserving the exclusions', tex`Solve \(\frac2{x-1}=\frac3{x+2}\).`, [
      ['Identify the numbers that would make a denominator zero', tex`x-1=0\Rightarrow x=1,\qquad x+2=0\Rightarrow x=-2`, 'Exclude 1 and −2 before you multiply.'],
      ['Multiply both sides by the common denominator', [tex`(x-1)(x+2)\frac2{x-1}=(x-1)(x+2)\frac3{x+2}`, tex`2(x+2)=3(x-1)`]],
      ['Distribute and collect', [tex`2x+4=3x-3`, tex`4+3=3x-2x`, tex`x=7`]],
      ['Check the original fractions', tex`\frac{2}{7-1}=\frac26=\frac13=\frac39=\frac3{7+2}`],
    ]),
    example('rational-form', 'Cancel a factor and keep the original domain', tex`Simplify \(\frac{x^2-16}{x-4}\) and state its domain restriction.`, [
      ['Exclude the value that makes the original denominator zero', tex`x-4=0\quad\Rightarrow\quad x\ne4`],
      ['Factor the difference of squares', tex`\frac{x^2-16}{x-4}=\frac{(x-4)(x+4)}{x-4}`],
      ['Cancel the nonzero common factor', tex`\frac{(x-4)(x+4)}{x-4}=x+4,\qquad x\ne4`, 'The simplified form agrees everywhere the original fraction was defined.'],
    ]),
  ],
  'algebra-ii-exponential-logarithmic': [
    example('example', 'Find when a growing balance reaches a target', 'An account starts at $200 and grows 4% per year. When will the model reach $260?', [
      ['Turn the percent into a yearly multiplier', tex`1+\frac4{100}=1+0.04=1.04`],
      ['Set the model equal to the target', tex`200(1.04)^t=260`, 'The 200 is the starting balance. The 260 is the balance we want to reach.'],
      ['Isolate the exponential part', [tex`\frac{200(1.04)^t}{200}=\frac{260}{200}`, tex`(1.04)^t=1.30`]],
      ['Take logarithms and move the exponent down', [tex`\log((1.04)^t)=\log(1.30)`, tex`t\log(1.04)=\log(1.30)`], 'The same log base on both sides preserves equality. The power rule turns the exponent into a multiplier.'],
      ['Divide and round at the end', tex`t=\frac{\log(1.30)}{\log(1.04)}\approx6.69\ \text{years}`, 'If you count only complete years, the first whole year at or above $260 is year 7.'],
    ]),
    example('decay', 'Build a model from a half-life', 'A 96-gram sample loses half its mass every 3 hours. Predict its mass at 6 hours.', [
      ['Count how many half-lives have elapsed', tex`n=\frac{t}{3}`, 'The denominator is 3 because one halving takes 3 hours.'],
      ['Combine the starting mass with the multiplier', tex`M(t)=96\left(\frac12\right)^{t/3}`],
      ['Substitute 6 hours and simplify', [tex`M(6)=96\left(\frac12\right)^{6/3}`, tex`M(6)=96\left(\frac14\right)=24\ \text{grams}`]],
    ]),
    example('log-boundary', 'Read a logarithm as an exponent and find its boundary', tex`For \(g(x)=\log_2(x-3)+1\), find \(g(7)\) and the vertical asymptote.`, [
      ['Substitute 7 into the argument', tex`g(7)=\log_2(7-3)+1=\log_2(4)+1`],
      ['Find the power of 2 that makes 4', [tex`2^2=4\Rightarrow\log_2(4)=2`, tex`g(7)=2+1=3`]],
      ['Find where the argument stops being positive', [tex`x-3>0\Rightarrow x>3`, tex`x-3=0\Rightarrow x=3`], 'The graph approaches the vertical line x = 3 from the right.'],
    ]),
  ],
  'algebra-ii-sequences-series': [
    example('arithmetic-term', 'Find a term using the common difference', 'Find the eighth term of the arithmetic sequence 9, 14, 19, …', [
      ['Subtract consecutive terms', tex`d=14-9=19-14=5`],
      ['Count how many increases reach term 8', tex`8-1=7`, 'The first term already equals 9, so reaching term 8 takes seven jumps.'],
      ['Multiply the jumps by the difference', tex`a_8=9+(8-1)(5)=9+35=44`],
    ]),
    example('sigma', 'Expand a sum from sigma notation', tex`Find \(\sum_{k=1}^{5}(2k+3)\).`, [
      ['Read the lower and upper limits', tex`k=1,2,3,4,5`, 'Include both endpoints. Each k creates one term.'],
      ['Substitute each value into the same rule', [tex`2(1)+3=5,\quad 2(2)+3=7`, tex`2(3)+3=9,\quad 2(4)+3=11`, tex`2(5)+3=13`]],
      ['Add the five terms', tex`5+7+9+11+13=45`],
    ]),
    example('example', 'Find a geometric sum by canceling matching terms', 'Find the sum of 3, 6, 12, and 24 using the common ratio.', [
      ['Calculate the ratio', tex`r=\frac63=\frac{12}{6}=\frac{24}{12}=2`],
      ['Write the original sum and multiply it by 2', [tex`S=3+6+12+24`, tex`2S=6+12+24+48`]],
      ['Subtract to cancel the middle terms', [tex`2S-S=(6+12+24+48)-(3+6+12+24)`, tex`S=48-3=45`], 'The matching 6, 12, and 24 appear once in each sum.'],
    ]),
  ],
  'algebra-ii-trigonometry': [
    example('example', 'Find tangent from an exact unit-circle angle', tex`Find \(\tan(5\pi/3)\) exactly.`, [
      ['Locate the angle and find the reference angle', [tex`\frac{3\pi}{2}<\frac{5\pi}{3}<2\pi`, tex`2\pi-\frac{5\pi}{3}=\frac{6\pi}{3}-\frac{5\pi}{3}=\frac{\pi}{3}`], 'This is Quadrant IV, where the horizontal coordinate is positive and the vertical coordinate is negative.'],
      ['Find the unit-circle magnitudes for a 60° angle', [tex`1^2-\left(\frac12\right)^2=\frac34`, tex`\sqrt{\frac34}=\frac{\sqrt3}{2}`], 'Halving an equilateral triangle of side 1 makes a right triangle with horizontal leg 1/2 and hypotenuse 1. The Pythagorean theorem gives the other leg.'],
      ['Apply the quadrant signs', tex`(\cos\theta,\sin\theta)=\left(\frac12,-\frac{\sqrt3}{2}\right)`],
      ['Divide sine by cosine', tex`\tan\theta=\frac{-\sqrt3/2}{1/2}=-\sqrt3`],
    ]),
    example('arc', 'Convert an angle to radians and find arc length', 'Find the length of the arc swept out by a 150° angle on a circle with radius 6 cm.', [
      ['Convert degrees to radians', tex`150^\circ\left(\frac{\pi}{180^\circ}\right)=\frac{150\pi}{180}=\frac{5\pi}{6}`],
      ['Multiply radius by the angle in radians', tex`s=r\theta=6\left(\frac{5\pi}{6}\right)=5\pi\ \text{cm}`],
    ]),
    example('identity', 'Use the Pythagorean identity with a quadrant sign', tex`Given \(\sin\theta=5/13\) in Quadrant II, find \(\cos\theta\) and \(\tan\theta\).`, [
      ['Substitute into the identity', [tex`\sin^2\theta+\cos^2\theta=1`, tex`\left(\frac5{13}\right)^2+\cos^2\theta=1`]],
      ['Isolate the squared cosine', tex`\cos^2\theta=1-\frac{25}{169}=\frac{144}{169}`],
      ['Choose the sign using Quadrant II', tex`\cos\theta=-\frac{12}{13}`, 'The horizontal coordinate is negative in Quadrant II.'],
      ['Divide to get tangent', tex`\tan\theta=\frac{5/13}{-12/13}=-\frac5{12}`],
    ]),
  ],
  'algebra-ii-periodic-models': [
    example('example', 'Build a cosine model from the maximum, minimum, and period', tex`A height ranges from 2 to 10 meters, peaks at \(t=3\) seconds, and repeats every 8 seconds. Write a model.`, [
      ['Average the extremes to find the midline', tex`k=\frac{10+2}{2}=\frac{12}{2}=6`],
      ['Take half their difference for the amplitude', tex`A=\frac{10-2}{2}=\frac82=4`],
      ['Make the input advance by one full turn every 8 seconds', tex`8B=2\pi\quad\Rightarrow\quad B=\frac{2\pi}{8}=\frac\pi4`],
      ['Shift the first peak to t = 3', [tex`t-3=0\quad\text{when}\quad t=3`, tex`L(t)=6+4\cos\!\left(\frac\pi4(t-3)\right)`], 'Cosine starts at its maximum when its input is zero.'],
      ['Check the peak and the low point half a period later', [tex`L(3)=6+4\cos(0)=6+4=10`, tex`L(7)=6+4\cos(\pi)=6-4=2`], 'Half of 8 seconds is 4, so the low point occurs at 3 + 4 = 7 seconds.'],
    ]),
    example('quarter-period', 'Sketch one cycle from five key points', tex`Sketch one full cycle of \(y=2\sin(\pi x/3)+1\), beginning at \(x=0\).`, [
      ['Find the period and quarter-period', [tex`T=\frac{2\pi}{\pi/3}=6`, tex`\frac T4=\frac64=1.5`]],
      ['Step forward by a quarter-period at a time', [tex`x=0,\ 1.5,\ 3,\ 4.5,\ 6`, tex`\sin(\pi x/3)=0,\ 1,\ 0,\ -1,\ 0`]],
      ['Multiply the sine outputs by 2 and add 1', [tex`y=1,\ 3,\ 1,\ -1,\ 1`, tex`(0,1),\ (1.5,3),\ (3,1),\ (4.5,-1),\ (6,1)`], 'Plot the five points and connect them with a smooth wave. The horizontal midline is y = 1.'],
    ], null, {
      kind: 'sine', coefficients: [2, Math.PI / 3, 0, 1], points: [[0, 1], [1.5, 3], [3, 1], [4.5, -1], [6, 1]],
      caption: 'The five marked points trace one full wave, from (0, 1) through (6, 1).',
    }),
    example('tangent-period', 'Read the period and midline of a shifted tangent', tex`Find the period, midline, and closest vertical asymptotes of \(y=\tan(2x)-1\).`, [
      ['Divide tangent’s base period by the input multiplier', tex`T=\frac{\pi}{|2|}=\frac\pi2`],
      ['Evaluate at x = 0', tex`y=\tan(0)-1=0-1=-1`, 'The vertical shift puts the midline at y = −1.'],
      ['Solve where the input reaches the closest undefined angles', [tex`2x=-\frac\pi2\quad\text{or}\quad 2x=\frac\pi2`, tex`x=-\frac\pi4\quad\text{or}\quad x=\frac\pi4`], 'These boundaries repeat every π/2.'],
    ]),
  ],
  'algebra-ii-probability': [
    example('example', 'Read conditional probability and independence from a table', 'A school counted 100 students. What is the chance a bus rider is a senior, and are being a senior and riding the bus independent?', [
      ['Restrict the sample to bus riders', tex`12+18=30\ \text{bus riders}`, '“Given that the student rides the bus” sends you to the Bus total, 30.'],
      ['Count seniors within that restriction', tex`P(\text{senior}\mid\text{bus})=\frac{12}{30}=\frac25`, 'The 12 comes from the cell where Senior and Bus meet.'],
      ['Compare with the overall probability of being a senior', [tex`12+28=40\ \text{seniors}`, tex`P(\text{senior})=\frac{40}{100}=\frac25`]],
      ['State the conclusion', tex`P(\text{senior}\mid\text{bus})=P(\text{senior})`, 'The probabilities are equal, so the events are independent in this group.'],
    ], { caption: 'Travel method by class year', headers: ['Class year', 'Bus', 'Other', 'Total'], rows: [['Senior', '12', '28', '40'], ['Other year', '18', '42', '60'], ['Total', '30', '70', '100']] }),
    example('union', 'Count a union without counting the overlap twice', 'Out of 50 students, 21 take art, 18 take music, and 7 take both. Find the probability that a student takes at least one.', [
      ['Add both group counts', tex`21+18=39`, 'Each of the 7 students in both groups was counted twice.'],
      ['Remove one copy of the overlap', tex`39-7=32`],
      ['Divide by everyone in the group', tex`P(A\cup M)=\frac{32}{50}=\frac{16}{25}=0.64`],
    ]),
    example('complement', 'Find how many are in neither group', 'In a group of 40, 16 play soccer, 12 play tennis, and 5 play both. Find the probability that a student plays neither.', [
      ['Count everyone who plays at least one sport', tex`16+12-5=23`],
      ['Subtract those students from the whole group', tex`40-23=17`],
      ['Divide by the original group size', tex`P((S\cup T)^c)=\frac{17}{40}=0.425`],
    ]),
  ],
  'algebra-ii-statistics': [
    example('example', 'Find an approximate normal tail probability', 'Normal scores have mean 60 and standard deviation 5. About what percentage is above 70?', [
      ['Measure 70’s distance from the mean', tex`70-60=10\ \text{points}`],
      ['Convert the distance to standard deviations', tex`z=\frac{70-60}{5}=\frac{10}{5}=2`, 'Divide by 5 because one standard deviation spans 5 points.'],
      ['Use the total area inside two standard deviations', tex`60-2(5)=50,\quad 60+2(5)=70`, 'The empirical rule puts about 95% from 50 to 70.'],
      ['Split the remaining area between the two tails', tex`\frac{100\%-95\%}{2}=\frac{5\%}{2}=2.5\%`, 'The normal model is symmetric. Above 70 is just the right-hand tail.'],
    ], { caption: 'Approximate normal areas', headers: ['Below 50', '50 to 70', 'Above 70'], rows: [['2.5%', '95%', '2.5%']], afterStep: 4 }),
    example('prediction', 'Substitute into a fitted regression model', tex`A model predicts height \(h(t)=-3t^2+15t+2\) in meters after \(t\) seconds. Find the predicted height at \(t=2\).`, [
      ['Substitute 2 everywhere t appears', tex`h(2)=-3(2)^2+15(2)+2`],
      ['Square first, then multiply', tex`h(2)=-3(4)+30+2`],
      ['Add and attach the output units', tex`h(2)=-12+30+2=20\ \text{meters}`, 'This is the prediction of the fitted model at 2 seconds.'],
    ]),
    example('model-choice', 'Recognize exponential growth in paired data', 'A culture is measured at equal time intervals. Which rule fits the readings in the table?', [
      ['Compare changes in the outputs', tex`15-10=5,\qquad22.5-15=7.5`, 'The differences vary, so a constant-slope rule does not fit all the readings.'],
      ['Compare ratios for each one-unit increase in time', tex`\frac{15}{10}=1.5,\qquad\frac{22.5}{15}=1.5`],
      ['Use the starting value and the common ratio', [tex`y=10(1.5)^t`, tex`y(3)=10(1.5)^3=33.75`]],
    ], { caption: 'Culture readings', headers: ['Time t', '0', '1', '2'], rows: [['Reading', '10', '15', '22.5']] }),
  ],
  'algebra-ii-inference': [
    example('example', 'Compare a result with a simulation under a claim', 'A simulation under a claimed proportion is centered at 0.50, with standard deviation 0.04. Is 0.61 unusual by the two-standard-deviation rule?', [
      ['Find two standard deviations', tex`2(0.04)=0.08`],
      ['Subtract and add that distance from the simulation center', [tex`0.50-0.08=0.42`, tex`0.50+0.08=0.58`]],
      ['Compare the observed result with the upper cutoff', tex`0.61>0.58`, '0.61 is unusual under this simulated claim by the stated rule.'],
    ]),
    example('interval', 'Build a two-standard-deviation interval around an estimate', 'A sample estimates that 64% support a proposal. Its simulated standard error is 0.02. Build the approximate 95% interval using two standard errors.', [
      ['Put the estimate and standard error on the same scale', tex`64\%=0.64,\qquad 0.02=2\ \text{percentage points}`],
      ['Calculate the margin of error', tex`2(0.02)=0.04`, 'The 2 is the multiplier given by the rule. The result is four percentage points.'],
      ['Subtract and add the margin around the sample estimate', [tex`0.64-0.04=0.60`, tex`0.64+0.04=0.68`, tex`[0.60,0.68]=[60\%,68\%]`]],
    ]),
    example('study-design', 'Connect random sampling and random assignment to different conclusions', 'A tutor wants to test whether a new schedule causes higher scores. Design a study for 40 volunteers.', [
      ['Define the treatment and comparison', tex`40\ \text{volunteers}\ \longrightarrow\ 20\ \text{new schedule}+20\ \text{current schedule}`, 'Use a random assignment to split the volunteers. Give both groups the same test.'],
      ['Compare the two group outcomes on the same scale', tex`\text{difference}=\text{new schedule mean}-\text{current schedule mean}`, 'Random assignment supports a causal comparison by balancing other factors across the groups on average.'],
      ['Check who the results can represent', null, 'The participants volunteered. A random sample from the intended population would support a broader generalization.'],
    ]),
  ],
};

module.exports.example = example;
