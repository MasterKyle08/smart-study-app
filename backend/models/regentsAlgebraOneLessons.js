const t = String.raw;
const eq = (id, prompt, answer, explanation) => ({ id, type: 'equation', prompt, answer, explanation });
const pick = (id, prompt, options, explanation) => ({ id, type: 'choice', prompt, options, answer: 0, explanation });

module.exports = (example) => ({
  'algebra-i-exponent-rules': {
    goal: 'Simplify powers of products and rewrite exponential expressions.',
    teaching: 'Multiply powers with the same base by adding exponents. Divide them by subtracting exponents. Raising a power to another power multiplies the exponents. A negative exponent moves the factor across the fraction bar.',
    examples: [
      example('example', 'Raise each factor to the outside power', t`Simplify \((3x^2y)^3\).`, [
        ['Distribute the exponent across the product', t`(3x^2y)^3=3^3(x^2)^3y^3`],
        ['Multiply the exponents on the same base', t`3^3x^{2\cdot3}y^3=27x^6y^3`, 'Only like bases combine. The coefficient is cubed, too.'],
      ]),
      example('quotient', 'Keep a negative exponent as a reciprocal', t`Simplify \(\frac{x^2y^5}{x^4y}\) for nonzero x and y.`, [
        ['Subtract the denominator exponents', t`x^{2-4}y^{5-1}=x^{-2}y^4`],
        ['Rewrite with positive exponents', t`x^{-2}y^4=\frac{y^4}{x^2}`],
      ]),
      example('base', 'Rewrite two powers using the same base', t`Compare \(4^{x+2}\) and \(16\cdot2^{2x}\).`, [
        ['Replace 4 by a power of 2', t`4^{x+2}=(2^2)^{x+2}=2^{2x+4}`],
        ['Rewrite 16 and combine matching bases', t`16\cdot2^{2x}=2^4\cdot2^{2x}=2^{2x+4}`, 'Both expressions are equivalent for every real x.'],
      ]),
    ],
    checks: [
      pick('power', t`Simplify \((2x^4)^3\).`, [t`\(8x^{12}\)`, t`\(6x^{12}\)`, t`\(8x^7\)`, t`\(2x^{12}\)`], 'Cube the 2 and multiply 4 by 3.'),
      pick('quotient', t`Simplify \(x^2/x^5\) for nonzero x.`, [t`\(\frac1{x^3}\)`, t`\(x^3\)`, t`\(x^7\)`, t`\(\frac1{x^7}\)`], 'Subtract to get a power of −3, then move it to the denominator.'),
    ],
  },
  'algebra-i-absolute-value': {
    goal: 'Plot absolute-value functions and shift their graphs horizontally and vertically.',
    teaching: 'Absolute value gives distance from zero. A graph of the form |x − h| + k has vertex (h, k). Start there, find points on both branches, and stop at the specified endpoints when the domain is restricted.',
    examples: [
      example('example', 'Graph a V shape on a restricted interval', t`Graph \(y=|x-1|-2\) over \(-2\le x\le4\).`, [
        ['Find where the expression inside the bars is zero', [t`x-1=0\ \Rightarrow\ x=1`, t`y=|1-1|-2=-2`]],
        ['Evaluate the two domain endpoints', [t`y(-2)=|-2-1|-2=1`, t`y(4)=|4-1|-2=1`]],
        ['Connect the endpoints to the vertex', t`(-2,1)\quad (1,-2)\quad (4,1)`, 'Include both endpoints because both domain inequalities include equality.'],
      ], null, { kind: 'absolute-value', coefficients: [1, 1, -2], domain: [-2, 4],
        points: [[-2, 1], [1, -2], [4, 1]], caption: 'Two straight segments join the closed endpoints to the vertex.' }),
      example('shift', 'Check the direction of a horizontal shift', t`Move \(f(x)=|x+2|\) three units right and one unit up.`, [
        ['Replace the input by x minus 3, then add 1 to the output', t`g(x)=f(x-3)+1=|(x-3)+2|+1`],
        ['Simplify and compare the vertices', [t`g(x)=|x-1|+1`, t`(-2,0)\longrightarrow(1,1)`]],
      ]),
      example('branches', 'Read where a V-shaped graph rises or falls', t`Where does \(f(x)=|x+4|\) decrease?`, [
        ['Locate the turning point', t`x+4=0\Rightarrow x=-4`],
        ['Compare the outputs to the left of the turning point', t`f(-6)=2,\quad f(-5)=1,\quad f(-4)=0`, 'As x increases toward −4, the outputs fall. The decreasing branch lies to the left of −4.'],
      ]),
    ],
    checks: [
      eq('evaluate', t`Find \(y\) when \(x=-2\) in \(y=|x-3|+1\).`, '6', 'The expression inside the bars is −5, so the output is 5+1.'),
      pick('shift', t`Which rule shifts \(f(x)\) right 2 and down 1?`, [t`\(f(x-2)-1\)`, t`\(f(x+2)-1\)`, t`\(f(x-2)+1\)`, t`\(f(x+1)-2\)`], 'Subtract 2 from the input and 1 from the output.'),
    ],
  },
  'algebra-i-fractions': {
    goal: 'Find a common denominator quickly, then add or subtract fractions exactly.',
    teaching: 'The denominator tells you the size of the pieces. Before adding or subtracting, rewrite both fractions using the same size pieces. Start with the larger denominator. If the smaller one divides it evenly, use it. Otherwise, try the next multiples of the larger number until one also divides evenly by the smaller number.',
    examples: [
      example('already-fits', 'Check the larger denominator first', t`Add \(\frac38+\frac14\).`, [
        ['Start with the larger denominator', t`8\div4=2`, 'The 2 is a whole number, so 8 works for both fractions. Keep the eighths as they are.'],
        ['Split each fourth into two eighths', t`\frac14=\frac{1\times2}{4\times2}=\frac28`, 'Multiply the top and bottom by the same 2. One fourth and two eighths cover the same amount.'],
        ['Count the eighths', t`\frac38+\frac28=\frac{3+2}{8}=\frac58`, 'Add the counts. The pieces are still eighths.'],
      ], null, null, {
        afterStep: 2, caption: 'One fourth and two eighths cover the same amount.',
        fractions: [[1, 4], [2, 8]],
      }),
      example('example', 'List multiples to find the least common denominator', t`Subtract \(\frac56-\frac14\).`, [
        ['Test the larger denominator, then count by it', [t`6\div4=1\frac12`, t`12\div4=3`], 'Try 6, then 12. The first quotient is not a whole number. The second is, so 12 is the first denominator that fits both.'],
        ['Find what each denominator needs to become 12', [t`12\div6=2`, t`12\div4=3`]],
        ['Multiply each fraction’s top and bottom by its own number', [t`\frac56=\frac{5\times2}{6\times2}=\frac{10}{12}`, t`\frac14=\frac{1\times3}{4\times3}=\frac3{12}`]],
        ['Subtract the counts of equal-sized pieces', t`\frac{10}{12}-\frac3{12}=\frac{10-3}{12}=\frac7{12}`, 'The denominator stays 12. Seven and twelve share no factor greater than 1.'],
      ], { caption: 'Start with the multiples of 6', headers: ['Try', 'Multiple of 6?', 'Also divisible by 4?'], rows: [['6', 'Yes', 'No'], ['12', 'Yes', 'Yes']], afterStep: 1 }),
      example('factors', 'Use prime factors when the numbers are larger', t`Find the least common denominator of \(\frac5{12}\) and \(\frac7{18}\), then add them.`, [
        ['Break each denominator into prime factors', [t`12=2^2\cdot3`, t`18=2\cdot3^2`]],
        ['Keep the most copies of each factor needed by either number', t`2^2\cdot3^2=4\cdot9=36`, 'Twelve needs two 2s. Eighteen needs two 3s. Keeping those counts makes a number divisible by both.'],
        ['Find the multiplier for each fraction', [t`36\div12=3\ \Rightarrow\ \frac5{12}=\frac{15}{36}`, t`36\div18=2\ \Rightarrow\ \frac7{18}=\frac{14}{36}`]],
        ['Add and check whether the answer reduces', t`\frac{15}{36}+\frac{14}{36}=\frac{29}{36}`, '29 and 36 have no common factor greater than 1.'],
      ]),
      example('reduce', 'Use a product if you are stuck, then reduce', t`Add \(\frac16+\frac13\) using \(6\times3\) as a common denominator.`, [
        ['Multiply the denominators for a common denominator', t`6\times3=18`, 'The product always works for positive denominators. The least denominator here is 6, which takes fewer steps.'],
        ['Rename both fractions as eighteenths', [t`\frac16=\frac{1\times3}{6\times3}=\frac3{18}`, t`\frac13=\frac{1\times6}{3\times6}=\frac6{18}`]],
        ['Add and divide top and bottom by the same factor', t`\frac3{18}+\frac6{18}=\frac9{18}=\frac{9\div9}{18\div9}=\frac12`],
      ]),
    ],
    checks: [
      eq('lcd', t`Find the **least** common denominator of \(\frac5{12}\) and \(\frac38\).`, '24', 'Start at 12. It is not divisible by 8. The next multiple, 24, is divisible by both.'),
      eq('add', t`Add \(\frac25+\frac16\). Enter an exact fraction.`, t`\frac{17}{30}`, t`30 is the first multiple of 6 divisible by 5. Use \(12/30+5/30=17/30\).`),
      eq('subtract', t`Subtract \(\frac3{10}-\frac7{15}\). Enter an exact fraction.`, t`-\frac16`, t`Use denominator 30: \(9/30-14/30=-5/30=-1/6\).`),
    ],
  },
  'algebra-i-numbers': {
    goal: 'Simplify real-number expressions and report quantities with appropriate units.',
    teaching: 'A rational number can be written as a fraction of integers with a nonzero denominator. Perfect square factors come out of a square root. When converting units, choose a conversion fraction that cancels the unit you are replacing.',
    examples: [
      example('example', 'Simplify radicals before combining them', t`Simplify \(\sqrt{45}+\sqrt{20}\).`, [
        ['Find the largest perfect square inside each radical', [t`45=9\cdot5`, t`20=4\cdot5`]],
        ['Take the root of each perfect square', [t`\sqrt{45}=\sqrt9\sqrt5=3\sqrt5`, t`\sqrt{20}=\sqrt4\sqrt5=2\sqrt5`]],
        ['Add coefficients of matching radicals', t`3\sqrt5+2\sqrt5=(3+2)\sqrt5=5\sqrt5`, 'The remaining factor is the same in both terms. The result is irrational.'],
      ]),
      example('rationalize', 'Remove a square root from the denominator', t`Rewrite \(\frac3{\sqrt7}\) with a rational denominator.`, [
        ['Choose a form of 1 that creates a perfect square', t`\frac{\sqrt7}{\sqrt7}=1`],
        ['Multiply numerator and denominator', t`\frac3{\sqrt7}\cdot\frac{\sqrt7}{\sqrt7}=\frac{3\sqrt7}{7}`, 'The denominator becomes 7 because the two identical square roots multiply to 7.'],
      ]),
      example('units', 'Convert the units before rounding', 'A pump moves 35 liters per hour. Report its rate in liters per minute to the nearest hundredth.', [
        ['Write a conversion that cancels hours', t`\frac{35\ \text{L}}{1\ \text{h}}\cdot\frac{1\ \text{h}}{60\ \text{min}}`],
        ['Divide, then round once', [t`\frac{35}{60}=0.5833\ldots`, t`0.58\ \text{L/min}`], 'The thousandths digit is 3, so the hundredths digit stays 8.'],
      ]),
      example('chain-units', 'Cancel units one at a time', 'A machine moves 2 yards of fabric each second. Find the rate in inches per minute.', [
        ['Cancel yards and then feet', [t`\frac{2\ \mathrm{yd}}{1\ \mathrm{s}}\cdot\frac{3\ \mathrm{ft}}{1\ \mathrm{yd}}=\frac{6\ \mathrm{ft}}{1\ \mathrm{s}}`, t`\frac{6\ \mathrm{ft}}{1\ \mathrm{s}}\cdot\frac{12\ \mathrm{in}}{1\ \mathrm{ft}}=\frac{72\ \mathrm{in}}{1\ \mathrm{s}}`]],
        ['Cancel seconds to get a per-minute rate', t`\frac{72\ \mathrm{in}}{1\ \mathrm{s}}\cdot\frac{60\ \mathrm{s}}{1\ \mathrm{min}}=4320\ \mathrm{in/min}`],
      ]),
      example('radical-product', 'Multiply radicals before taking out perfect squares', t`Simplify \((2\sqrt{15})(3\sqrt{10})\).`, [
        ['Multiply the coefficients and the radicands', t`(2\cdot3)\sqrt{15\cdot10}=6\sqrt{150}`],
        ['Pull the perfect square out and multiply', t`6\sqrt{25\cdot6}=6(5\sqrt6)=30\sqrt6`],
      ]),
    ],
    checks: [
      eq('radical', t`Simplify \(\sqrt{27}+\sqrt{12}\).`, t`5\sqrt{3}`, t`Use perfect square factors \(9\) and \(4\): \(3\sqrt3+2\sqrt3=5\sqrt3\).`),
      eq('units', 'Convert 24 miles per hour to miles per minute.', '0.4', 'Divide by 60 because one hour contains 60 minutes.'),
    ],
  },
  'algebra-i-modeling': {
    goal: 'Write equations and inequalities from a situation, then interpret the solution.',
    teaching: 'Name the variable with units. A one-time charge is a constant, and a rate multiplies the variable. “At most” means less than or equal to. If the variable counts objects, use whole numbers that satisfy all restrictions.',
    examples: [
      example('example', 'Translate a budget into an inequality', 'A gym charges $9 plus $4 per visit. You have at most $30. How many visits can you pay for?', [
        ['Write the charge in terms of visits v', t`\text{cost}=9+4v`],
        ['Use the budget as an upper bound', [t`9+4v\le30`, t`4v\le21`, t`v\le\frac{21}{4}=5.25`]],
        ['Check the nearest whole numbers', [t`9+4(5)=29\le30`, t`9+4(6)=33>30`], 'The maximum is 5 whole visits.'],
      ]),
      example('constraints', 'Test both inequalities in a system', 'A cart holds up to 8 boxes or 30 kg, whichever limit comes first. Small boxes weigh 2 kg and large boxes weigh 5 kg. Can it carry 4 small and 5 large boxes?', [
        ['Write one inequality per limit', [t`x+y\le8`, t`2x+5y\le30`]],
        ['Substitute the proposed numbers in both', [t`4+5=9>8`, t`2(4)+5(5)=33>30`], 'The pair fails both limits. Failing even one would rule it out.'],
        ['Test a nearby feasible choice', [t`4+4=8\le8`, t`2(4)+5(4)=28\le30`]],
      ]),
      example('formula', 'Rearrange a formula to isolate a variable', t`Solve \(P=2l+2w\) for \(w\), then use \(P=36\) and \(l=11\).`, [
        ['Subtract the length term', t`P-2l=2w`],
        ['Divide the entire left side by 2', t`w=\frac{P-2l}{2}`],
        ['Substitute the given measurements', t`w=\frac{36-2(11)}2=\frac{14}2=7`],
      ]),
    ],
    checks: [
      eq('budget', 'A subscription costs $7 plus $3 per lesson. With $26, what is the maximum number of whole lessons?', '6', t`\(7+3n\le26\) gives \(n\le19/3\). Six fits the budget and seven does not.`),
      pick('constraint', t`Which inequality means 12 seats at most, with x adults and y children?`, ['x + y ≤ 12','x + y ≥ 12','x − y ≤ 12','12(x + y) ≤ 1'], 'Add the groups and use 12 as the upper bound.'),
    ],
  },
  'algebra-i-polynomials': {
    goal: 'Use matching powers, distribution, and factoring to simplify polynomials.',
    teaching: 'Combine terms only when their variables have the same powers. When subtracting a group, change every sign inside it. When multiplying, distribute every term to every term. Factoring reverses distribution and can make the zeros visible.',
    examples: [
      example('example', 'Subtract every term in the second polynomial', t`Simplify \((4x^2+x-9)-(x^2-3x+2)\).`, [
        ['Distribute the negative sign', t`4x^2+x-9-x^2+3x-2`],
        ['Group by power', t`(4-1)x^2+(1+3)x+(-9-2)`],
        ['Finish the coefficient arithmetic', t`3x^2+4x-11`],
      ]),
      example('product', 'Expand a product with four smaller products', t`Expand \((x+4)(2x-3)\).`, [
        ['Multiply x by each term in the second factor', t`x(2x)+x(-3)=2x^2-3x`],
        ['Multiply 4 by each term in the second factor', t`4(2x)+4(-3)=8x-12`],
        ['Combine the two linear terms', t`2x^2-3x+8x-12=2x^2+5x-12`],
      ]),
      example('zeros', 'Factor a difference of squares and find its zeros', t`Factor \(4x^2-9\) and find the zeros.`, [
        ['Rewrite each term as a square', t`4x^2-9=(2x)^2-3^2`],
        ['Use one plus factor and one minus factor', t`(2x-3)(2x+3)`, 'The middle terms cancel when you multiply the factors.'],
        ['Set both factors to zero separately', [t`2x-3=0\ \Rightarrow\ x=\frac32`, t`2x+3=0\ \Rightarrow\ x=-\frac32`]],
      ]),
      example('structure', 'Read polynomial structure and factor out the common term', t`Describe and factor \(6x^3-24x\).`, [
        ['Read the highest power, leading coefficient, and constant', t`\text{degree}=3,\quad\text{leading coefficient}=6,\quad\text{constant}=0`],
        ['Divide each term by the common factor', t`6x^3-24x=6x(x^2-4)`],
        ['Factor the remaining difference of squares', t`6x(x^2-4)=6x(x-2)(x+2)`],
      ]),
    ],
    checks: [
      eq('subtract', t`Simplify \((5x^2+x)-(2x^2-3x+7)\).`, '3x^2+4x-7', 'Change all three signs in the second polynomial, then combine like terms.'),
      eq('multiply', t`Expand \((2x+3)(x-1)\).`, '2x^2+x-3', t`The products are \(2x^2,-2x,3x,-3\).`),
    ],
  },
  'algebra-i-quadratic-solving': {
    goal: 'Solve quadratic equations exactly and use them to find intersections.',
    teaching: 'Set the equation equal to zero before factoring or using the formula. A squared expression can have a positive or negative square root. For a line and a parabola, set their y-values equal and substitute each solution back to get the full points.',
    examples: [
      example('example', 'Complete the square to get both solutions', t`Solve \(x^2+8x+7=0\).`, [
        ['Move the constant and calculate what completes the square', [t`x^2+8x=-7`, t`\left(\frac82\right)^2=16`]],
        ['Add 16 to both sides', [t`x^2+8x+16=-7+16`, t`(x+4)^2=9`], 'The 4 in the binomial comes from halving the coefficient of x.'],
        ['Take both roots and subtract 4', [t`x+4=3\quad\text{or}\quad x+4=-3`, t`x=-1\quad\text{or}\quad x=-7`]],
      ]),
      example('formula', 'Substitute into the quadratic formula', t`Solve \(2x^2-3x-2=0\).`, [
        ['Read the coefficients with their signs', t`a=2,\quad b=-3,\quad c=-2`],
        ['Find the value under the radical', t`b^2-4ac=(-3)^2-4(2)(-2)=9+16=25`],
        ['Use the plus and minus cases separately', [t`x=\frac{-(-3)\pm\sqrt{25}}{2(2)}=\frac{3\pm5}{4}`, t`x=\frac84=2\quad\text{or}\quad x=-\frac24=-\frac12`]],
      ]),
      example('intersections', 'Find both points where a line meets a parabola', t`Solve the system \(y=x^2-6\) and \(y=x-2\).`, [
        ['Set the two heights equal', [t`x^2-6=x-2`, t`x^2-x-4=0`]],
        ['Compute the discriminant and use the formula', [t`(-1)^2-4(1)(-4)=17`, t`x=\frac{1\pm\sqrt{17}}{2}`]],
        ['Put each x-value into the line', t`y=x-2=\frac{-3\pm\sqrt{17}}{2}`, 'Pair the plus signs together for one point and the minus signs together for the other.'],
      ]),
    ],
    checks: [
      eq('constant', t`What number completes the square in \(x^2+12x+\square\)?`, '36', 'Half of 12 is 6, and 6 squared is 36.'),
      pick('roots', t`What are the two solutions to \((x-1)^2=9\)?`, ['−2 and 4','1 and 4','−3 and 3','−4 and 2'], 'Solve x−1=3 and x−1=−3 separately.'),
    ],
  },
  'algebra-i-function-notation': {
    goal: 'Evaluate functions and sequences, and read the meaning of domain and rate.',
    teaching: 'A function gives each input exactly one output. Substitute into the rule matching the input. In context, check which inputs make sense. An average rate of change divides the change in outputs by the change in inputs.',
    examples: [
      example('example', 'Choose the correct rule in a piecewise function', t`Find \(f(3)\) when \(f(x)=\begin{cases}x+5&x<3\\2x+1&x\ge3\end{cases}\).`, [
        ['Test the input against both conditions', t`3<3\ \text{is false};\qquad 3\ge3\ \text{is true}`],
        ['Substitute into the second rule', t`f(3)=2(3)+1=6+1=7`],
        ['Compare an input just before the boundary', t`f(2)=2+5=7`, 'Different inputs may share an output. Each individual input still has exactly one output.'],
      ]),
      example('average-rate', 'Find the slope between two points on a curve', t`Find the average rate of \(f(x)=x^2+2\) from \(x=1\) to \(x=4\).`, [
        ['Substitute both inputs', [t`f(1)=1^2+2=3`, t`f(4)=4^2+2=18`]],
        ['Use end minus start for both changes', [t`\Delta y=18-3=15`, t`\Delta x=4-1=3`]],
        ['Divide change in output by change in input', t`\frac{\Delta y}{\Delta x}=\frac{15}{3}=5`],
      ]),
      example('sequence', 'Turn a recursive pattern into an explicit rule', 'A sequence begins at 11 and adds 4 to the previous term. Find a rule and the sixth term.', [
        ['Write the first few terms', t`11,\quad 11+4=15,\quad 15+4=19`],
        ['Count additions from term 1 to term n', t`a_n=11+4(n-1)`, 'A sequence has positive integers as its inputs. The first term uses zero additions.'],
        ['Substitute 6 for the term number', t`a_6=11+4(6-1)=31`],
      ]),
      example('sequence-gap', 'Find the difference when terms are missing', t`An arithmetic sequence has \(a_1=-7\) and \(a_4=8\). Find \(a_8\).`, [
        ['Count the transitions between the known terms', t`4-1=3`],
        ['Divide the total change by the number of transitions', t`d=\frac{8-(-7)}{3}=5`],
        ['Use seven transitions from the first term', t`a_8=-7+7(5)=28`],
      ]),
      example('shift', 'Shift a graph by changing every output', t`Let \(f(x)=x^2\) and \(g(x)=f(x)-3\). Where does the vertex move?`, [
        ['Evaluate the original rule at x = 0', t`f(0)=0^2=0`],
        ['Use the same x in the new rule', t`g(0)=f(0)-3=0-3=-3`],
        ['Read the vertex of the shifted graph', t`(0,0)\longrightarrow(0,-3)`, 'Every output decreases by 3, so the graph moves straight down.'],
      ]),
      example('vertical-line', 'Check a graph for repeated inputs', 'Which represents y as a function of x, a circle around the origin or an upward-opening parabola?', [
        ['Test a single input in the circle', t`x^2+y^2=9,\ x=0\ \Rightarrow\ y=-3\ \text{or}\ y=3`, 'The vertical line x = 0 hits twice, so the same input has two outputs.'],
        ['Test the structure of an upward-opening parabola', t`y=x^2,\ x=0\ \Rightarrow\ y=0`, 'Squaring any single input gives one output, so no vertical line hits twice.'],
      ]),
      example('graph-domain', 'Read a graph’s domain from left to right', 'A segment starts at an open point (−2, 3) and ends at a closed point (6, 5). Find its domain.', [
        ['Read the horizontal coordinates of the endpoints', t`-2\quad\text{to}\quad6`],
        ['Exclude the open end and include the closed end', t`-2<x\le6\quad\Longleftrightarrow\quad(-2,6]`],
      ]),
    ],
    checks: [
      eq('piecewise', t`If \(f(x)=\begin{cases}x+8 & x<0\\ x^2+3 & x\ge0\end{cases}\), find \(f(0)\).`, '3', 'Zero is included in the second condition. Use 0 squared plus 3.'),
      eq('average-rate', t`Find the average rate of \(g(x)=x^2\) on \([2,5]\).`, '7', t`\(g(5)-g(2)=25-4=21\). Divide by \(5-2=3\).`),
    ],
  },
  'algebra-i-exponentials': {
    goal: 'Build and compare linear and exponential models from data and percentages.',
    teaching: 'For equal input steps, linear models add a constant amount and exponential models multiply by a constant factor. Use 1 plus the decimal increase for growth, and 1 minus the decimal decrease for decay.',
    examples: [
      example('example', 'Tell linear and exponential tables apart', 'The table shows two balances at equal time intervals. Which is linear, and which is exponential?', [
        ['Compare differences in A', t`30-20=10,\qquad40-30=10`, 'Balance A earns a fixed amount.'],
        ['Compare ratios in B', t`\frac{30}{20}=1.5,\qquad\frac{45}{30}=1.5`, 'Balance B grows by the same factor.'],
        ['Use 20 as both starting values', [t`A(t)=20+10t`, t`B(t)=20(1.5)^t`]],
      ], { caption: 'Balances by period', headers: ['Period','0','1','2'], rows: [['Balance A','20','30','40'],['Balance B','20','30','45']] }),
      example('decay', 'Convert a percent decrease into a multiplier', 'A machine worth $500 loses 20% of its current value each year. Find its modeled value after two years.', [
        ['Find the portion that remains', t`100\%-20\%=80\%=0.80`],
        ['Multiply by the factor twice', [t`V(1)=500(0.8)=400`, t`V(2)=400(0.8)=320`]],
        ['Write the rule for year t', t`V(t)=500(0.8)^t`, 'The second loss is $80 because it is 20% of $400.'],
      ]),
      example('rewrite', 'Rewrite a two-year factor as a yearly factor', t`A model is \(80(1.44)^{t/2}\), where t is measured in years. What is its yearly growth rate?`, [
        ['Recognize the two-year multiplier', t`t=2\ \Rightarrow\ 1.44^{2/2}=1.44`],
        ['Take the square root for one year', t`\sqrt{1.44}=1.20,\quad 1.20^2=1.44`],
        ['Rewrite the model and read the rate', [t`80(1.20)^t`, t`1.20-1=0.20=20\%`]],
      ]),
      example('geometric', 'Write the formula for a geometric sequence', 'Find the nth term and fifth term of 96, 48, 24, …', [
        ['Compare consecutive terms as ratios', t`r=48/96=24/48=\frac12`],
        ['Count the multiplications starting at term 1', t`a_n=96\left(\frac12\right)^{n-1}`],
        ['Substitute 5 for the term number', t`a_5=96\left(\frac12\right)^4=\frac{96}{16}=6`],
      ]),
      example('overtake', 'Use a table to find the first whole time a model overtakes another', t`Find the first positive integer t at which \(4(2)^t>6t+10\).`, [
        ['Evaluate both expressions at the same input', [t`t=1:\quad 4(2)=8,\quad6(1)+10=16`, t`t=2:\quad4(4)=16,\quad6(2)+10=22`, t`t=3:\quad4(8)=32,\quad6(3)+10=28`]],
        ['Choose the first row where the exponential is larger', t`32>28\quad\Rightarrow\quad t=3`],
      ]),
    ],
    checks: [
      eq('decay', t`In \(120(0.72)^t\), enter the percent decrease per period as a number.`, '28', 'The amount keeps 72% per period, so it loses 28%.'),
      eq('ratio', 'An exponential model has consecutive values 40, 50, and 62.5. Find the common multiplier.', '1.25', '50/40 and 62.5/50 both equal 1.25.'),
    ],
  },
  'algebra-i-distributions': {
    goal: 'Summarize a distribution with frequencies, quartiles, and measures resistant to outliers.',
    teaching: 'Sort the values first. A dot plot counts every observation. A box plot uses the minimum, first quartile, median, third quartile, and maximum. Subtract the first quartile from the third to find the interquartile range.',
    examples: [
      example('example', 'Build a five-number summary from a sorted list', 'Use the data 1, 3, 3, 5, 7, 9, 9, 15 to find the values for a box plot.', [
        ['Mark the two middle values', t`\text{median}=\frac{5+7}{2}=6`],
        ['Find the middle of each half', [t`Q_1=\frac{3+3}{2}=3`, t`Q_3=\frac{9+9}{2}=9`]],
        ['Use the endpoints and find the middle-half spread', [t`\text{minimum}=1,\quad\text{maximum}=15`, t`\text{IQR}=Q_3-Q_1=9-3=6`], 'Draw the box from 3 to 9, mark the median at 6, and extend the whiskers to 1 and 15.'],
      ]),
      example('frequencies', 'Turn repeated values into counts', 'The recorded values are 1, 2, 2, 2, 3, 3, 4. Use the counts to describe the dot plot.', [
        ['Count every occurrence', t`\text{Total dots}=1+3+2+1=7`],
        ['Identify the tallest stack', t`\text{Mode}=2`, 'Place three dots above 2 because three observations equal 2.'],
      ], { caption: 'Counts for the dot plot', headers: ['Value','1','2','3','4'], rows: [['Count','1','3','2','1']] }),
      example('outlier', 'See how a large value affects the mean and median', 'Compare the data 3, 4, 6, 7, 10 before and after changing 10 to 40.', [
        ['Find the middle of each list', t`\text{median}=6\quad\text{in both lists}`],
        ['Compare the means', [t`\frac{3+4+6+7+10}{5}=\frac{30}{5}=6`, t`\frac{3+4+6+7+40}{5}=\frac{60}{5}=12`]],
        ['Explain the difference', null, 'The median still uses the third value. The mean rises because every value contributes to the total.'],
      ]),
      example('standard-deviation', 'Compare standard deviations with the same mean', 'Compare the spread of the full sets (2, 4, 6) and (0, 4, 8).', [
        ['Find each mean', t`\frac{2+4+6}{3}=\frac{0+4+8}{3}=4`],
        ['Square the differences from each mean', [t`A:\quad (-2)^2,\ 0^2,\ 2^2=4,\ 0,\ 4`, t`B:\quad (-4)^2,\ 0^2,\ 4^2=16,\ 0,\ 16`]],
        ['Take the square root of the average squared difference', [t`\sigma_A=\sqrt{\frac83}\approx1.63`, t`\sigma_B=\sqrt{\frac{32}{3}}\approx3.27`], 'The second set is more spread out, so it has the larger standard deviation. On a calculator, use the population value when these numbers are the full set.'],
      ]),
    ],
    checks: [
      eq('iqr', 'Find the IQR of 2, 4, 6, 8, 12, 14, 16, 20.', '10', 'The lower-half median is 5 and the upper-half median is 15. Subtract to get 10.'),
      pick('resistant', 'Which measure of center is usually preferred for a distribution with a large outlier?', ['Median','Mean','Range','Maximum'], 'The median uses the middle position, so one extreme value usually has little effect.'),
    ],
  },
  'algebra-i-data-models': {
    goal: 'Read relative frequencies and interpret scatterplots, fitted lines, and correlation.',
    teaching: 'Choose the correct group total for a relative frequency. A residual is observed minus predicted. The slope describes predicted change per input unit. Correlation describes how closely a scatterplot follows a straight-line trend.',
    examples: [
      example('example', 'Use the right total in a two-way table', 'What fraction of evening students walk to class? What fraction of walkers attend in the evening?', [
        ['Restrict to evening students for the first question', t`\frac{9}{30}=\frac3{10}`, 'Use the Evening row total because the question starts with evening students.'],
        ['Restrict to walkers for the second question', t`\frac{9}{21}=\frac37`, 'Use the Walk column total because the question starts with walkers. The numerator stays 9 because the same cell meets both conditions.'],
      ], { caption: 'Travel by class time', headers: ['Class','Walk','Other','Total'], rows: [['Morning','12','8','20'],['Evening','9','21','30'],['Total','21','29','50']] }),
      example('residual', 'Find a prediction and its residual', t`A fitted line \(y=10+3x\) predicts points after x hours of practice. A student practiced 4 hours and scored 19. Find the residual.`, [
        ['Substitute into the line to get the prediction', t`\widehat{y}=10+3(4)=22`],
        ['Subtract predicted from observed', t`\text{residual}=y-\widehat{y}=19-22=-3`, 'The observed point is 3 below the fitted line.'],
        ['Interpret slope and intercept with units', t`m=3\ \text{points/hour},\qquad b=10\ \text{points}`, 'Each extra hour predicts 3 more points. At zero hours the model predicts 10 points.'],
      ]),
      example('correlation', 'Describe a scatterplot trend without claiming causation', t`A scatterplot relating travel distance and travel time has correlation \(r=0.91\). Interpret it.`, [
        ['Use the sign for direction', t`r=0.91>0`, 'Longer distances tend to go with longer travel times.'],
        ['Use the magnitude for strength', t`|r|=0.91`, 'This is close to 1, indicating a strong linear relationship. Travel speed and route can also affect travel time.'],
      ]),
      example('regression', 'Fit a line from paired data and report r', t`Fit a linear regression to \((0,1),(1,3),(2,6),(3,7)\). Report the equation and r to hundredths.`, [
        ['Enter matching x and y values in two calculator lists', t`L_1=(0,1,2,3),\qquad L_2=(1,3,6,7)`, 'The values in the same position form a point. On a TI-84, use STAT → EDIT to enter them.'],
        ['Run linear regression with x first and y second', t`\hat y=2.10x+1.10`, 'On a TI-84, choose STAT → CALC → LinReg(ax+b). Turn on diagnostics if the calculator hides r.'],
        ['Round the coefficient and interpret its sign and strength', t`r\approx0.98`, 'The positive sign gives direction. A value close to 1 indicates a strong linear fit.'],
      ], { caption: 'Paired data for the regression', headers: ['x', 'y'], rows: [['0', '1'], ['1', '3'], ['2', '6'], ['3', '7']] }),
      example('scatter', 'Estimate at an input between plotted values', 'Estimate the output at x = 5 from the scatterplot.', [
        ['Find nearby points on either side of x = 5', t`(4,6)\quad\text{and}\quad(6,8)`],
        ['Read the trend between those points', t`\frac{6+8}{2}=7`, 'Five is halfway between 4 and 6. The nearby trend suggests 7 as a reasonable estimate.'],
      ], null, { kind: 'scatter', points: [[1,2],[2,4],[3,5],[4,6],[6,8],[7,10]], caption: 'The scatterplot rises from lower left to upper right.' }),
      example('complete-table', 'Fill a two-way table from partial totals', 'Among 50 students, 21 are in the morning class and 30 take the bus. Of the morning students, 13 take the bus. Find the four group counts.', [
        ['Fill the remaining morning cell', t`21-13=8\ \text{morning non-riders}`],
        ['Use the bus total to find evening riders', t`30-13=17\ \text{evening riders}`],
        ['Find the evening total, then its remaining cell', t`50-21=29,\qquad29-17=12\ \text{evening non-riders}`],
      ]),
    ],
    checks: [
      eq('residual', 'The fitted line predicts 15, and the actual value is 19. Find the residual.', '4', 'Subtract predicted from observed: 19−15=4.'),
      pick('correlation', t`What does \(r=-0.86\) tell you?`, ['A strong negative linear relationship','A strong positive linear relationship','A weak negative linear relationship','A proven causal relationship'], 'The sign is negative and the magnitude is close to 1.'),
    ],
  },
});
